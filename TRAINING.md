# Обучение ML-моделей — подробная документация

Три модели обучались последовательно на **Kaggle Notebooks** (GPU Tesla P100-PCIE-16GB, 16 GB VRAM).  
Все ноутбуки находятся в `notebooks/`, артефакты — в `notebooks/training_artifacts/`.

---

## Содержание

1. [Общие принципы](#общие-принципы)
2. [Модель 1 — Type Classifier (ResNet50)](#модель-1--type-classifier-resnet50)
3. [Модель 2 — Chest Pathology Detector (DenseNet121)](#модель-2--chest-pathology-detector-densenet121)
4. [Модель 3 — Bone Pathology Detector (DenseNet169)](#модель-3--bone-pathology-detector-densenet169)
5. [TensorBoard и артефакты](#tensorboard-и-артефакты)
6. [Сравнительная таблица](#сравнительная-таблица)

---

## Общие принципы

Все три модели следуют одному паттерну обучения:

### 2-фазный transfer learning

```
Phase 1 (frozen backbone, ~5 эпох)
  → Обучается только голова (classifier head)
  → Высокий LR (1e-3), быстрая сходимость
  → Backbone заморожен — ImageNet веса не трогаются

Phase 2 (unfrozen backbone, ~10-15 эпох)
  → Весь граф разморожен
  → Дифференциальный LR: backbone << head (в 10-100× меньше)
  → Fine-tuning всей сети
```

Это стандартный подход для медицинской визуализации: ImageNet признаки (края, текстуры) переносятся хорошо, fine-tuning позволяет адаптировать deep features к рентгеновским снимкам.

### Воспроизводимость

```python
SEED = 42
random.seed(SEED)
np.random.seed(SEED)
torch.manual_seed(SEED)
torch.cuda.manual_seed_all(SEED)
torch.backends.cudnn.deterministic = True
torch.backends.cudnn.benchmark = False
```

### Нормализация (ImageNet, все модели)

```python
mean = [0.485, 0.456, 0.406]
std  = [0.229, 0.224, 0.225]
```

---

## Модель 1 — Type Classifier (ResNet50)

**Ноутбук:** `notebooks/01-type-classifier.ipynb`  
**Задача:** бинарная классификация — `chest` (0) vs `bone` (1)

---

### Датасеты

| Датасет | Класс | Макс. снимков | Источник |
|---|---|---|---|
| ChestX-ray14 (NIH) | chest (0) | 50 000 | 12 папок `images_001..012/images/*.png` |
| MURA v1.1 (Stanford) | bone (1) | 40 009 | `train/XR_*/patient*/study*/*.png` |

Итого: **90 009 снимков** (50k chest + 40k bone).

Ограничение `MAX_SAMPLES_PER_CLASS = 50 000` для балансировки классов.  
После shuffle + стратифицированного сплита:

| Сплит | Всего | chest | bone |
|---|---|---|---|
| Train (80%) | 72 007 | 40 000 | 32 007 |
| Val (10%) | 9 000 | 5 000 | 4 000 |
| Test (10%) | 9 002 | 5 000 | 4 002 |

Сплит делался **стратифицированно** — раздельно для chest и bone, затем перемешивались. Утечки нет.

---

### Архитектура

```
ResNet50 (weights=IMAGENET1K_V2)
  ├── conv1, bn1, relu, maxpool
  ├── layer1 (3 bottleneck blocks)
  ├── layer2 (4 bottleneck blocks)
  ├── layer3 (6 bottleneck blocks)
  ├── layer4 (3 bottleneck blocks)
  └── avgpool → flatten (2048-dim)
       └── [ЗАМЕНЁН classifier]
            Dropout(p=0.3)
            Linear(2048 → 2)

Параметры: 23 512 130 всего
           4 098 trainable (Phase 1, только голова)
           23 512 130 trainable (Phase 2)
```

---

### Аугментации

**Train:**

```python
transforms.Compose([
    transforms.Resize(256),
    transforms.RandomResizedCrop(224, scale=(0.8, 1.0)),
    transforms.RandomHorizontalFlip(),
    transforms.RandomRotation(10),
    transforms.ColorJitter(brightness=0.2, contrast=0.2),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])
```

**Val / Test / Inference:**

```python
transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])
```

Image size: **224×224** (стандарт ResNet).

---

### Loss функция

```python
criterion = nn.CrossEntropyLoss()

# Формула:
# L = -Σ y_i * log(softmax(logit_i))
# Для 2 классов эквивалентно Binary Cross-Entropy с sigmoid
```

`pos_weight` **не используется** — классы практически сбалансированы (50k vs 40k).

---

### Оптимизатор

| Фаза | Оптимизатор | LR | Параметры |
|---|---|---|---|
| Phase 1 (frozen, 5 эпох) | Adam | `1e-3` | только `model.fc` |
| Phase 2 (unfrozen, 10 эпох) | Adam | `1e-4` | все параметры |

```python
# Phase 1
optimizer = optim.Adam(model.fc.parameters(), lr=1e-3)

# Phase 2 (после unfreeze)
optimizer = optim.Adam(model.parameters(), lr=1e-4)
```

---

### Scheduler

```python
scheduler = optim.lr_scheduler.ReduceLROnPlateau(
    optimizer,
    mode='max',       # отслеживаем val_accuracy (максимизируем)
    patience=3,       # ждём 3 эпохи без улучшения
    factor=0.1        # LR *= 0.1 при срабатывании
)
scheduler.step(val_acc)  # вызов после каждой эпохи
```

Использовался **одинаковый scheduler** в обеих фазах (сброс при переключении).

---

### DataLoader

```python
DataLoader(
    dataset,
    batch_size=128,
    shuffle=True,      # только train
    num_workers=0,
    pin_memory=True    # ускорение передачи на GPU
)
```

`num_workers=0` — ограничение Kaggle.  
**AMP не использовался** (модель маленькая, P100 справляется без mixed precision).

---

### Цикл обучения

```python
# 15 эпох всего (5 frozen + 10 unfrozen)
for epoch in range(TOTAL_EPOCHS):
    if epoch == FROZEN_EPOCHS:
        # Разморозить backbone
        for param in model.parameters():
            param.requires_grad = True
        optimizer = Adam(model.parameters(), lr=1e-4)
        scheduler = ReduceLROnPlateau(...)

    train_loss, train_acc = train_one_epoch(model, train_loader, criterion, optimizer)
    val_loss, val_acc, val_auc, ... = validate(model, val_loader, criterion)
    scheduler.step(val_acc)

    # Сохраняем лучшую модель по val_accuracy
    if val_acc > best_val_acc:
        best_val_acc = val_acc
        torch.save(checkpoint, 'checkpoint_best.pth')
```

Чекпоинт сохраняет: `model_state_dict`, `optimizer_state_dict`, `best_val_acc`, историю loss/acc.

---

### Финальный экспорт

```python
# Сохраняем только state_dict (без optimizer)
torch.save(best_model_state, 'type_classifier.pth')

# Маппинг классов
class_mapping = {"0": "chest", "1": "bone"}
```

Размер файла: **~90 MB**.

---

### Результаты

| Метрика | Train best | Val best | Test |
|---|---|---|---|
| Accuracy | — | **99.99%** | **99.97%** |
| AUC-ROC | — | — | **0.9999** |
| F1 (weighted) | — | — | 0.9997 |
| Loss | — | — | 0.0024 |

```
              precision    recall  f1-score   support
chest              1.00      1.00      1.00      5000
bone               1.00      1.00      1.00      4002
accuracy                               1.00      9002
```

Обучение на GPU заняло ~35 минут.

---

## Модель 2 — Chest Pathology Detector (DenseNet121)

**Ноутбук:** `notebooks/02-chest-pathology-detector-light(1).ipynb`  
**Задача:** multi-label классификация 14 патологий (CheXpert разметка)

---

### Датасеты

Соревнование Kaggle **Grand X-Ray SLAM**, два независимых датасета:

| Датасет | Роль | Снимков | Пациентов |
|---|---|---|---|
| Division A | Train + Val | 107 374 | 32 076 |
| Division B | Cross-institution тест | 108 494 | 32 077 |

Division B **не участвует в обучении** — только финальная оценка generalization.

**Patient-level split** внутри Division A:

```python
gss = GroupShuffleSplit(n_splits=1, test_size=0.15, random_state=42)
tr_idx, vl_idx = next(gss.split(df, groups=df['Patient_ID']))
```

| Сплит | Снимков | Пациентов |
|---|---|---|
| Train | 91 223 | 27 264 |
| Val | 16 151 | 4 812 |
| Cross-test (Div B) | 108 494 | 32 077 |

`assert len(train_patients & val_patients) == 0` — утечки нет.  
Среднее патологий на снимок: **3.53** (многие снимки имеют несколько патологий).

---

### Распределение классов и pos_weight

Датасет сильно несбалансирован. `pos_weight` клипируется в [1.0, 10.0]:

```python
pos_counts = df[PATHOLOGIES].sum().values
neg_counts = len(df) - pos_counts
pos_weights = np.clip(neg_counts / (pos_counts + 1e-5), a_min=1.0, a_max=10.0)
pos_weight_tensor = torch.tensor(pos_weights, dtype=torch.float32).to(device)
```

| Патология | Pos | Neg | % pos | pos_weight |
|---|---|---|---|---|
| Lung Opacity | 48 626 | 58 748 | 45.3% | 1.21 |
| Atelectasis | 38 834 | 68 540 | 36.2% | 1.76 |
| Enlarged Cardiomediastinum | 37 856 | 69 518 | 35.3% | 1.84 |
| Support Devices | 37 661 | 69 713 | 35.1% | 1.85 |
| Cardiomegaly | 35 000 | 72 374 | 32.6% | 2.07 |
| No Finding | 33 957 | 73 417 | 31.6% | 2.16 |
| Pleural Effusion | 34 242 | 73 132 | 31.9% | 2.14 |
| Consolidation | 29 384 | 77 990 | 27.4% | 2.65 |
| Edema | 26 671 | 80 703 | 24.8% | 3.03 |
| Fracture | 14 984 | 92 390 | 14.0% | 6.17 |
| Pneumonia | 14 379 | 92 995 | 13.4% | 6.47 |
| Lung Lesion | 11 899 | 95 475 | 11.1% | 8.02 |
| Pneumothorax | 8 814 | 98 560 | 8.2% | **10.00** |
| Pleural Other | 7 061 | 100 313 | 6.6% | **10.00** |

---

### Архитектура

```
DenseNet121 (weights=IMAGENET1K_V1)
  ├── features:
  │    ├── conv0, norm0, relu0, pool0
  │    ├── denseblock1 + transition1
  │    ├── denseblock2 + transition2
  │    ├── denseblock3 + transition3
  │    └── denseblock4 (← Grad-CAM target)
  │         norm5
  │         AdaptiveAvgPool2d(1) → flatten (1024-dim)
  │
  └── [ЗАМЕНЁН classifier]
       Dropout(p=0.3)
       Linear(1024 → 14)

Параметры: 7 037 824 всего (7.0M)
```

Выход: 14 независимых логитов. При инференсе применяется `sigmoid` отдельно к каждому — multi-label.

---

### Аугментации

**Train (albumentations):**

```python
train_transform = A.Compose([
    A.RandomResizedCrop(size=(512, 512), scale=(0.8, 1.0), ratio=(0.9, 1.1)),
    A.HorizontalFlip(p=0.5),
    A.Rotate(limit=15, p=0.3),
    A.ShiftScaleRotate(shift_limit=0.05, scale_limit=0.1, rotate_limit=0, p=0.3),
    A.CLAHE(clip_limit=4.0, tile_grid_size=(8, 8), p=0.3),
    A.ColorJitter(brightness=0.15, contrast=0.15, saturation=0.1, hue=0.02, p=0.3),
    A.OneOf([
        A.ElasticTransform(alpha=1, sigma=50, p=1.0),
        A.GridDistortion(num_steps=5, distort_limit=0.1, p=1.0),
    ], p=0.15),
    A.GaussNoise(var_limit=(5, 25), p=0.2),
    A.Normalize(mean=MEAN, std=STD),
    ToTensorV2(),
])
```

**Val / Test:**

```python
val_transform = A.Compose([
    A.Resize(height=512, width=512),
    A.Normalize(mean=MEAN, std=STD),
    ToTensorV2(),
])
```

**TTA (4 варианта, для submission):**

```python
tta_transforms = [
    val_transform,                              # оригинал
    Compose([Resize, HorizontalFlip(p=1.0), Normalize, ToTensor]),
    Compose([Resize, Rotate(limit=5, p=1.0), Normalize, ToTensor]),
    Compose([Resize, RandomBrightnessContrast(..., p=1.0), Normalize, ToTensor]),
]
# Финальный скор = mean по 4 вариантам
```

Изображения читаются как **grayscale** → конвертируются в RGB:
```python
image = cv2.imread(path, cv2.IMREAD_GRAYSCALE)
image = cv2.cvtColor(image, cv2.COLOR_GRAY2RGB)
```

Image size: **512×512**.

---

### Loss функция — Focal Loss с pos_weight

```python
class FocalLoss(nn.Module):
    def __init__(self, alpha=0.25, gamma=2.0, pos_weight=None):
        super().__init__()
        self.alpha = alpha
        self.gamma = gamma
        self.register_buffer('pos_weight', pos_weight)

    def forward(self, logits, targets):
        # BCE с pos_weight для дисбаланса классов
        bce = F.binary_cross_entropy_with_logits(
            logits, targets,
            reduction='none',
            pos_weight=self.pos_weight
        )
        # Focal модификатор: фокус на трудных примерах
        pt = torch.exp(-bce)
        focal = self.alpha * (1 - pt) ** self.gamma * bce
        return focal.mean()

criterion = FocalLoss(
    alpha=0.25,
    gamma=2.0,
    pos_weight=pos_weight_tensor  # 14-элементный тензор
)
```

**Почему Focal Loss?**

- `pos_weight` компенсирует дисбаланс (меньше позитивных примеров → больший вес)
- `gamma=2.0` → легко классифицируемые примеры (pt→1) получают вес (1-pt)²≈0 — они почти не вносят вклад в loss
- `alpha=0.25` → дополнительное взвешивание позитивного класса
- Итог: модель фокусируется на трудных, редких и неверно классифицированных примерах

---

### Оптимизатор

**Phase 1 (frozen, 5 эпох):**

```python
optimizer = torch.optim.AdamW(
    filter(lambda p: p.requires_grad, model.parameters()),
    lr=1e-3,
    weight_decay=1e-5
)
```

Обучается только `model.classifier` (~1K параметров).

**Phase 2 (unfrozen, 15 эпох) — дифференциальный LR:**

```python
optimizer = torch.optim.AdamW([
    {'params': model.features.parameters(), 'lr': 1e-5},   # backbone: медленно
    {'params': model.classifier.parameters(), 'lr': 1e-4}, # head: быстро
], weight_decay=1e-5)
```

Backbone получает LR в **10× меньше** — тонкая настройка без разрушения ImageNet признаков.

**Отличие Adam vs AdamW:**  
AdamW реализует weight decay правильно (не через градиент, а отдельно), что предотвращает "утечку" регуляризации через adaptive rates.

---

### Scheduler

**Phase 1:**

```python
scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(
    optimizer,
    T_max=5,        # полный период = 5 эпох
    eta_min=1e-5    # минимальный LR
)
```

Cosine annealing: LR плавно убывает по косинусу от 1e-3 до 1e-5 за 5 эпох.

**Phase 2:**

```python
scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
    optimizer,
    mode='max',
    patience=3,    # 3 эпохи без улучшения mean_auc
    factor=0.5     # LR *= 0.5 (мягче, чем 0.1 у Модели 1)
)
scheduler.step(mean_auc)
```

---

### Mixup (Phase 2)

```python
MIXUP_ALPHA = 0.2

def mixup_data(x, y, alpha=0.2):
    lam = np.random.beta(alpha, alpha)   # λ ~ Beta(0.2, 0.2)
    idx = torch.randperm(x.size(0), device=x.device)
    mixed_x = lam * x + (1 - lam) * x[idx]
    return mixed_x, y, y[idx], lam

def mixup_criterion(criterion, pred, y_a, y_b, lam):
    return lam * criterion(pred, y_a) + (1 - lam) * criterion(pred, y_b)
```

Применяется с вероятностью **50%** в каждом батче Phase 2:

```python
if use_mixup and np.random.rand() < 0.5:
    images, y_a, y_b, lam = mixup_data(images, labels, alpha=0.2)
    loss = mixup_criterion(criterion, outputs, y_a, y_b, lam)
else:
    loss = criterion(outputs, labels)
```

Mixup улучшает generalization: модель учится на "смешанных" примерах, что снижает переобучение на редких паттернах.

---

### AMP (Automatic Mixed Precision)

```python
from torch.amp import autocast, GradScaler

scaler = GradScaler('cuda')

# В train loop:
with autocast('cuda'):
    outputs = model(images)
    loss = criterion(outputs, labels)

optimizer.zero_grad()
scaler.scale(loss).backward()
scaler.unscale_(optimizer)
torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
scaler.step(optimizer)
scaler.update()
```

AMP переключает вычисления в float16 → в 2× меньше VRAM, быстрее матмул на P100.  
`GradScaler` предотвращает underflow градиентов в float16.

---

### Gradient Clipping

```python
torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
```

Обрезает норму градиентов до 1.0 — стабилизирует обучение при больших learning rate или сложных батчах.

---

### Early Stopping (Phase 2)

```python
EARLY_STOP_PATIENCE = 5
patience_counter = 0

if mean_auc > best_auc:
    best_auc = mean_auc
    patience_counter = 0
    torch.save(model.state_dict(), 'checkpoint_best.pth')
else:
    patience_counter += 1

if patience_counter >= EARLY_STOP_PATIENCE:
    print(f'Early stopping at epoch {epoch+1}')
    break
```

---

### Session Checkpointing (Kaggle)

Kaggle сессии прерываются. Каждые 3 эпохи сохраняется полный чекпоинт:

```python
if (epoch + 1) % 3 == 0:
    torch.save({
        'model_state_dict': model.state_dict(),
        'optimizer_state_dict': optimizer.state_dict(),
        'best_auc': best_auc,
        'history': history,
        'global_epoch': global_epoch,
        'phase': 2,
        'epoch_in_phase': epoch,
    }, MODEL_DIR / 'checkpoint_session.pth')
```

`RESUME = True` + `RESUME_PATH` позволяют продолжить с любой эпохи.

---

### DataLoader

```python
DataLoader(
    dataset,
    batch_size=32,
    shuffle=True,
    num_workers=2,
    pin_memory=True,
    drop_last=True    # для train: избегаем неполных батчей с Mixup
)
```

---

### Цикл обучения (полный)

```
Phase 1 (5 эпох):
  frozen backbone, AdamW lr=1e-3, CosineAnnealing
  без Mixup
  Сохраняем checkpoint_best.pth при лучшем val AUC

Phase 2 (до 15 эпох):
  unfrozen backbone
  AdamW: backbone lr=1e-5, head lr=1e-4
  ReduceLROnPlateau (patience=3, factor=0.5)
  Mixup alpha=0.2 (p=0.5 per batch)
  Early stopping patience=5
  Grad-CAM в TensorBoard каждые 5 эпох
  Session checkpoint каждые 3 эпохи
```

---

### Оптимальные пороги (Youden's J)

После обучения на val-сете Division A подбираем optimal threshold для каждого класса:

```python
for i, name in enumerate(PATHOLOGIES):
    fpr, tpr, thresholds = roc_curve(labels[:, i], preds[:, i])
    j_scores = tpr - fpr          # Youden's J = Sensitivity + Specificity - 1
    best_idx = np.argmax(j_scores)
    optimal_thresholds[name] = float(thresholds[best_idx])
```

Youden's J максимизирует баланс sensitivity/specificity.  
Сохраняется в `optimal_thresholds.json` и загружается ML-сервисом при инференсе.

| Патология | Threshold | TPR | Specificity | J |
|---|---|---|---|---|
| Atelectasis | 0.5400 | 0.820 | 0.826 | 0.646 |
| Cardiomegaly | 0.5879 | 0.863 | 0.854 | 0.717 |
| Consolidation | 0.5840 | 0.866 | 0.864 | 0.730 |
| Edema | 0.5825 | 0.868 | 0.845 | 0.713 |
| Enlarged Cardiomediastinum | 0.5742 | 0.932 | 0.894 | 0.827 |
| Fracture | 0.5938 | 0.896 | 0.801 | 0.697 |
| Lung Lesion | 0.5112 | 0.755 | 0.757 | 0.512 |
| Lung Opacity | 0.5269 | 0.754 | 0.912 | 0.666 |
| No Finding | 0.5908 | 0.847 | 0.799 | 0.646 |
| Pleural Effusion | 0.5532 | 0.865 | 0.805 | 0.670 |
| Pleural Other | 0.5586 | 0.761 | 0.837 | 0.598 |
| Pneumonia | 0.5801 | 0.811 | 0.805 | 0.616 |
| Pneumothorax | 0.5859 | 0.815 | 0.836 | 0.650 |
| Support Devices | 0.5562 | 0.916 | 0.886 | 0.802 |
| **Средний** | **0.566** | | | |

---

### Результаты

**AUC-ROC по классам (Division A val → Division B cross-test):**

| Патология | Div A (val) | Div B (cross) | Δ |
|---|---|---|---|
| Enlarged Cardiomediastinum | 0.9715 | 0.9736 | +0.0021 |
| Support Devices | 0.9619 | 0.9645 | +0.0026 |
| Cardiomegaly | 0.9346 | 0.9364 | +0.0018 |
| Edema | 0.9328 | 0.9366 | +0.0039 |
| Consolidation | 0.9325 | 0.9350 | +0.0025 |
| Fracture | 0.9264 | 0.9284 | +0.0020 |
| Pleural Effusion | 0.9098 | 0.9143 | +0.0045 |
| Atelectasis | 0.9026 | 0.9132 | +0.0107 |
| No Finding | 0.9010 | 0.9068 | +0.0058 |
| Lung Opacity | 0.9009 | 0.9035 | +0.0026 |
| Pneumonia | 0.8881 | 0.8942 | +0.0060 |
| Pleural Other | 0.8827 | 0.8790 | −0.0038 |
| Pneumothorax | 0.8987 | 0.8951 | −0.0036 |
| Lung Lesion | 0.8345 | 0.8470 | +0.0124 |
| **MEAN** | **0.9127** | **0.9163** | **+0.0035** |

Модель лучше обобщается на Division B чем на val-сете — признак отсутствия переобучения. Разница +0.0035 статистически незначима.

**Classification report (optimal thresholds, val):**

| | micro avg | macro avg | weighted avg |
|---|---|---|---|
| Precision | 0.629 | 0.593 | 0.687 |
| Recall | 0.849 | 0.841 | 0.849 |
| F1 | 0.723 | 0.675 | 0.747 |

Высокий recall при умеренной precision — целенаправленный выбор: в медицине пропустить патологию хуже, чем ложная тревога.

Обучение заняло **~6 часов** (GPU P100).

---

## Модель 3 — Bone Pathology Detector (DenseNet169)

**Ноутбук:** `notebooks/03-bone-pathology.ipynb`  
**Задача:** multi-task — определение части тела (7 классов) + патология (binary)

---

### Датасеты

| Датасет | Снимков | Разметка | Источник |
|---|---|---|---|
| MURA v1.1 (Stanford) | ~40 000 | body_part + normal/abnormal | Kaggle |
| FracAtlas | ~4 000 | только abnormal | Kaggle |

**MURA парсинг:**

```python
# Структура: train/XR_ELBOW/patient00001/study1_positive/image1.png
# body_part: из XR_* → 'elbow', 'finger', ...
# label: 'positive' → 1 (abnormal), 'negative' → 0 (normal)
# patient_id: из папки patient*
```

**FracAtlas парсинг:**

```python
# Все снимки аномальные (переломы)
# body_part_idx = -1  ← исключён из body part CrossEntropy
# label = 1 (abnormal)
```

**Patient-level split:**

```
Train:  MURA train split + все FracAtlas
Val:    первая ½ MURA valid (по patient_id)
Test:   вторая ½ MURA valid (по patient_id)
```

| Сплит | Снимков |
|---|---|
| Train | 37 529 |
| Val | 1 632 |
| Test | 1 565 |

---

### Распределение по частям тела (MURA)

| EN | RU | ~Снимков | Баланс normal/abnormal |
|---|---|---|---|
| wrist | Запястье | 10 000 | ~50/50 |
| shoulder | Плечо | 8 000 | ~50/50 |
| elbow | Локоть | 7 000 | ~50/50 |
| hand | Кисть | 5 500 | ~50/50 |
| finger | Палец | 5 000 | ~50/50 |
| humerus | Плечевая кость | 2 500 | ~50/50 |
| forearm | Предплечье | 2 000 | ~50/50 |

MURA сбалансирован по abnormal/normal в каждой части тела — `pos_weight ≈ 1.0`.

---

### pos_weight для BCE

```python
n_normal   = (train_df['label'] == 0).sum()
n_abnormal = (train_df['label'] == 1).sum()
pos_weight_val = n_normal / max(n_abnormal, 1)
# Результат ≈ 1.0 (датасет сбалансирован)
pos_weight_tensor = torch.tensor([pos_weight_val]).to(device)
```

FracAtlas добавляет аномальные снимки → лёгкий перевес в сторону abnormal, pos_weight корректирует.

---

### Архитектура — Multi-task DenseNet169

```
DenseNet169 (weights=IMAGENET1K_V1)
  └── features (backbone)
       ├── conv0, norm0, relu0, pool0
       ├── denseblock1 + transition1
       ├── denseblock2 + transition2
       ├── denseblock3 + transition3
       └── denseblock4 (← Grad-CAM target)

  AdaptiveAvgPool2d(1) → flatten (1664-dim)

  ├── body_part_head:         # задача 1: 7 классов
  │    Linear(1664 → 512)
  │    ReLU()
  │    Dropout(0.3)
  │    Linear(512 → 7)
  │    [softmax при inference]
  │
  └── pathology_head:         # задача 2: binary
       Linear(1664 → 256)
       ReLU()
       Dropout(0.3)
       Linear(256 → 1)
       [sigmoid при inference]
```

Общий backbone делится между двумя головами — признаки первых слоёв (структура кости) полезны для обеих задач.

---

### Аугментации

**Train (albumentations):**

```python
train_transform = A.Compose([
    A.RandomResizedCrop(size=(512, 512), scale=(0.8, 1.0)),
    A.HorizontalFlip(p=0.5),
    A.Rotate(limit=15, p=0.3),
    A.RandomBrightnessContrast(brightness_limit=0.15, contrast_limit=0.15, p=0.3),
    A.CLAHE(clip_limit=4.0, p=0.2),
    A.ShiftScaleRotate(shift_limit=0.05, scale_limit=0.1, rotate_limit=0, p=0.3),
    A.GaussNoise(var_limit=(5, 25), p=0.2),
    A.Normalize(mean=MEAN, std=STD),
    ToTensorV2(),
])
```

**Val / Test:**

```python
val_transform = A.Compose([
    A.Resize(height=512, width=512),
    A.Normalize(mean=MEAN, std=STD),
    ToTensorV2(),
])
```

Отличие от Модели 2: нет `ElasticTransform` и `GridDistortion` — кости менее вариативны в форме чем патологии лёгких. Mixup также не применялся.

Image size: **512×512**.

---

### Loss функция — комбинированный (BCE + CrossEntropy)

```python
BODY_PART_LOSS_W = 0.3   # вес body part (вспомогательная задача)
PATHOLOGY_LOSS_W = 0.7   # вес патологии (главная задача)

ce_criterion  = nn.CrossEntropyLoss()
bce_criterion = nn.BCEWithLogitsLoss(pos_weight=pos_weight_tensor)

def combined_loss(bp_logits, path_logits, bp_targets, path_targets):
    # Pathology loss (все снимки — MURA + FracAtlas)
    path_loss = bce_criterion(
        path_logits.squeeze(1),   # (B, 1) → (B,)
        path_targets.float()
    )

    # Body part loss (только MURA, FracAtlas исключён через маску)
    valid_mask = bp_targets >= 0    # FracAtlas: body_part_idx = -1
    if valid_mask.sum() > 0:
        bp_loss = ce_criterion(
            bp_logits[valid_mask],
            bp_targets[valid_mask]
        )
    else:
        bp_loss = torch.tensor(0.0, device=bp_logits.device)

    # Взвешенная сумма
    total_loss = PATHOLOGY_LOSS_W * path_loss + BODY_PART_LOSS_W * bp_loss
    return total_loss, bp_loss.item(), path_loss.item()
```

**Почему такое соотношение 0.7/0.3?**

- Главная медицинская цель — обнаружить патологию (AUC по патологии важнее accuracy части тела)
- Задача части тела вспомогательная: помогает backbone лучше выучить анатомические признаки
- 0.3 достаточно чтобы body part head учился, не мешая pathology head

---

### Оптимизатор

**Phase 1 (frozen, 5 эпох):**

```python
optimizer = torch.optim.AdamW(
    filter(lambda p: p.requires_grad, model.parameters()),
    lr=1e-3,
    weight_decay=1e-4   # сильнее, чем у Модели 2 (1e-5)
)
```

Обучаются только `body_part_head` и `pathology_head`.

**Phase 2 (unfrozen, 15 эпох) — дифференциальный LR:**

```python
optimizer = torch.optim.AdamW([
    {'params': model.features.parameters(), 'lr': 1e-5},          # backbone
    {'params': model.body_part_head.parameters(), 'lr': 1e-4},    # head 1
    {'params': model.pathology_head.parameters(), 'lr': 1e-4},    # head 2
], weight_decay=1e-4)
```

3 отдельные группы параметров с разными LR.

---

### Scheduler

**Phase 1:**

```python
scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(
    optimizer,
    T_max=5,
    eta_min=1e-5
)
```

**Phase 2:**

```python
scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
    optimizer,
    mode='max',       # метрика: val pathology AUC
    patience=3,
    factor=0.1        # жёстче, чем у Модели 2 (0.5)
)
scheduler.step(val_pathology_auc)
```

---

### AMP и Gradient Clipping

```python
scaler = GradScaler('cuda')

with autocast('cuda'):
    bp_logits, path_logits = model(images)
    loss, bp_loss, path_loss = combined_loss(bp_logits, path_logits, bp_labels, path_labels)

optimizer.zero_grad()
scaler.scale(loss).backward()
scaler.unscale_(optimizer)
torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
scaler.step(optimizer)
scaler.update()
```

---

### Early Stopping (Phase 2)

```python
EARLY_STOP_PATIENCE = 7  # терпимее, чем у Модели 2 (5)
patience_counter = 0

if val_auc > best_auc:
    best_auc = val_auc
    patience_counter = 0
    torch.save(model.state_dict(), 'checkpoint_best.pth')
else:
    patience_counter += 1

if patience_counter >= EARLY_STOP_PATIENCE:
    break
```

---

### DataLoader

```python
DataLoader(
    dataset,
    batch_size=16,     # вдвое меньше, чем Модель 2
    shuffle=True,
    num_workers=2,
    pin_memory=True,
    drop_last=True
)
```

Batch size 16 из-за: 512×512 × 2 task heads × float16 ≈ требуется больше VRAM, чем у Модели 2 (batch=32).

---

### Grad-CAM для multi-task модели

Стандартный Grad-CAM берёт backward от одного скаляра. Для multi-task выбирается `pathology_head`:

```python
def generate_gradcam(self, image):
    tensor = self.transform(image).unsqueeze(0).to(self.device)
    tensor.requires_grad_(False)

    self.model.eval()
    body_part_out, pathology_out = self.model(tensor)
    self.model.zero_grad()

    # Backward от pathology скора (главная задача)
    pathology_out[0, 0].backward()

    # Вычисляем CAM по сохранённым activations и gradients
    return self.gradcam.compute(input_shape=tensor.shape[2:])
```

---

### Оптимальный порог патологии

```python
fpr, tpr, thresholds = roc_curve(val_labels, val_probs)
j_scores = tpr - fpr
best_idx = np.argmax(j_scores)
optimal_threshold = thresholds[best_idx]
# → 0.5317
```

Сохраняется в `bone_config.json`:

```json
{
    "architecture": "densenet169_multitask",
    "num_body_parts": 7,
    "body_parts": ["elbow", "finger", "forearm", "hand", "humerus", "shoulder", "wrist"],
    "image_size": 512,
    "normalization": {"mean": [0.485, 0.456, 0.406], "std": [0.229, 0.224, 0.225]},
    "pathology_threshold": 0.53173828125,
    "pathology_auc": 0.8923964597827654,
    "body_part_accuracy": 0.9699680511182108,
    "per_body_part_auc": { ... }
}
```

---

### Результаты

**Тест-сет (MURA valid, часть 2):**

| Метрика | Значение |
|---|---|
| Pathology AUC-ROC | **0.8924** |
| Pathology Accuracy | 82.30% |
| Sensitivity (Recall) | 79.76% |
| Specificity | 84.59% |
| Body Part Accuracy | **97.00%** |
| Optimal Threshold | 0.5317 |
| Train samples | 37 529 |
| Val samples | 1 632 |
| Test samples | 1 565 |
| Epochs | 20 |

**Per body part AUC (pathology):**

| Часть тела | AUC |
|---|---|
| Elbow (Локоть) | **0.9569** |
| Humerus (Плечевая кость) | 0.9386 |
| Wrist (Запястье) | 0.9018 |
| Shoulder (Плечо) | 0.8809 |
| Forearm (Предплечье) | 0.8780 |
| Hand (Кисть) | 0.8624 |
| Finger (Палец) | 0.8528 |

**Classification report (pathology, optimal threshold):**

```
              precision    recall  f1-score   support
normal            0.824     0.858     0.841       824
abnormal          0.835     0.796     0.815       741
accuracy                              0.829      1565
macro avg         0.829     0.827     0.828      1565
```

Обучение заняло **~4 часа** (GPU P100).

---

## TensorBoard и артефакты

### Что логируется

| Метрика | Компонент |
|---|---|
| `Loss/train`, `Loss/val` | Все 3 модели |
| `Metrics/accuracy`, `Metrics/auc` | Модель 1 |
| `Metrics/mean_auc` | Модель 2 |
| `Metrics/pathology_auc`, `Metrics/bp_accuracy` | Модель 3 |
| `LearningRate` | Все 3 модели |
| `GradCAM` (каждые 5 эпох Phase 2) | Модели 2 и 3 |
| PR-кривые по каждому классу | Модель 2 |
| Граф модели | Модели 1 и 3 |
| `hparams` | Все 3 модели |

### Просмотр локально

```bash
pip install tensorboard

# Все 3 эксперимента вместе
tensorboard --logdir notebooks/training_artifacts/ --port 6006

# По отдельности
tensorboard --logdir notebooks/training_artifacts/type_classifier/tensorboard_logs/
tensorboard --logdir notebooks/training_artifacts/chest_pathology/finish_checpoint/tensorboard_logs/
tensorboard --logdir notebooks/training_artifacts/bone_pathology/tensorboard_logs/
```

### Структура артефактов

```
notebooks/training_artifacts/
├── type_classifier/
│   ├── metrics/
│   │   ├── test_metrics.json          # accuracy, AUC, F1, loss, split sizes
│   │   └── classification_report.json # по каждому классу
│   ├── model/
│   │   ├── type_classifier.pth        # 90 MB, state_dict
│   │   ├── checkpoint_best.pth        # полный чекпоинт (+ optimizer)
│   │   └── class_mapping.json         # {"0": "chest", "1": "bone"}
│   ├── plots/
│   │   ├── training_curves.png
│   │   ├── confusion_matrix.png
│   │   ├── roc_curve.png
│   │   └── misclassified_examples.png
│   └── tensorboard_logs/
│
├── chest_pathology/finish_checpoint/
│   ├── metrics/
│   │   ├── test_metrics.json
│   │   ├── classification_report.json
│   │   ├── per_class_auc.json
│   │   ├── per_class_auc_cross_institution.json
│   │   └── optimal_thresholds.json    # → копируется в ml-service/model_weights/
│   ├── model/
│   │   ├── chest_pathology.pth        # 30 MB
│   │   └── checkpoint_best.pth
│   └── plots/
│       ├── training_curves.png
│       ├── class_distribution.png
│       ├── cooccurrence_matrix.png
│       ├── per_class_auc.png
│       ├── cross_institution_auc.png
│       ├── roc_curves_all_classes.png
│       ├── precision_recall_curves.png
│       └── gradcam_examples.png
│
└── bone_pathology/
    ├── metrics/
    │   ├── test_metrics.json
    │   ├── classification_report.json
    │   ├── optimal_threshold.json
    │   └── per_bodypart_auc.json
    ├── model/
    │   ├── bone_pathology.pth         # 57 MB
    │   ├── checkpoint_best.pth
    │   └── bone_config.json           # → копируется в ml-service/model_weights/
    └── plots/
        ├── training_curves.png
        ├── class_distribution.png
        ├── body_part_distribution.png
        ├── confusion_matrix_pathology.png
        ├── confusion_matrix_body_part.png
        ├── per_bodypart_auc.png
        ├── roc_curve.png
        ├── gradcam_examples.png
        └── worst_predictions.png
```

---

## Сравнительная таблица

| Параметр | Type Classifier | Chest Pathology | Bone Pathology |
|---|---|---|---|
| **Архитектура** | ResNet50 | DenseNet121 | DenseNet169 (multi-task) |
| **Задача** | Binary classification | Multi-label (14 cls) | Multi-task (7 cls + binary) |
| **Image size** | 224×224 | 512×512 | 512×512 |
| **Датасет** | ChestX14 + MURA | CheXpert Div A+B | MURA + FracAtlas |
| **Train samples** | 72 007 | 91 223 | 37 529 |
| **Batch size** | 128 | 32 | 16 |
| **Loss** | CrossEntropyLoss | FocalLoss (α=0.25, γ=2.0) | BCE (0.7) + CE (0.3) |
| **pos_weight** | нет | да (14 значений) | да (1 значение) |
| **Optimizer Phase 1** | Adam | AdamW | AdamW |
| **LR Phase 1** | 1e-3 | 1e-3 | 1e-3 |
| **Optimizer Phase 2** | Adam | AdamW (diff. LR) | AdamW (diff. LR, 3 группы) |
| **LR backbone Phase 2** | 1e-4 (единый) | 1e-5 | 1e-5 |
| **LR head Phase 2** | 1e-4 (единый) | 1e-4 | 1e-4 |
| **Weight decay** | нет | 1e-5 | 1e-4 |
| **Scheduler Phase 1** | ReduceLROnPlateau | CosineAnnealingLR | CosineAnnealingLR |
| **Scheduler Phase 2** | ReduceLROnPlateau | ReduceLROnPlateau (f=0.5) | ReduceLROnPlateau (f=0.1) |
| **Mixup** | нет | alpha=0.2, p=0.5 | нет |
| **AMP** | нет | GradScaler('cuda') | GradScaler('cuda') |
| **Grad clip** | нет | 1.0 | 1.0 |
| **Early stopping** | нет | patience=5 | patience=7 |
| **Аугментации** | torchvision | albumentations (10 трансформов) | albumentations (8 трансформов) |
| **Frozen эпох** | 5 | 5 | 5 |
| **Unfrozen эпох** | 10 | 15 | 15 |
| **Всего эпох** | 15 | 20 | 20 |
| **GPU время** | ~35 мин | ~6 часов | ~4 часа |
| **Размер .pth** | 90 MB | 30 MB | 57 MB |
| **Лучшая метрика** | AUC **0.9999** | Mean AUC **0.9127** | Pathology AUC **0.8924** |

---

> Все ноутбуки обучались с `SEED=42` для воспроизводимости.  
> GPU: Tesla P100-PCIE-16GB (Kaggle free tier).  
> Финальные веса: `ml-service/model_weights/*.pth`
