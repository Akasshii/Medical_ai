# Medical AI — Система анализа рентгеновских снимков

Веб-приложение для управления пациентами и AI-анализа медицинских изображений (рентгеновских снимков). Каскадный pipeline из 3 ML-моделей автоматически классифицирует тип снимка, обнаруживает патологии и генерирует Grad-CAM тепловые карты для визуализации зон интереса.

---

## Содержание

1. [Архитектура системы](#архитектура-системы)
2. [Технологический стек](#технологический-стек)
3. [База данных](#база-данных)
4. [ML Pipeline — как всё работает](#ml-pipeline--как-всё-работает)
5. [Модель 1 — Type Classifier (ResNet50)](#модель-1--type-classifier-resnet50)
6. [Модель 2 — Chest Pathology Detector (DenseNet121)](#модель-2--chest-pathology-detector-densenet121)
7. [Модель 3 — Bone Pathology Detector (DenseNet169)](#модель-3--bone-pathology-detector-densenet169)
8. [Grad-CAM визуализация](#grad-cam-визуализация)
9. [Инструкция по запуску](#инструкция-по-запуску)
10. [API Reference](#api-reference)
11. [Метрики и результаты](#метрики-и-результаты)

---

## Архитектура системы

```
                          ┌──────────────────────────────────────┐
                          │            Пользователь (врач)        │
                          └───────────────┬──────────────────────┘
                                          │
                          ┌───────────────▼──────────────────────┐
                          │   React Frontend (Ant Design 5)       │
                          │   Vite + TypeScript, port 3000        │
                          │   Zustand state, Recharts, Axios      │
                          └───────────────┬──────────────────────┘
                                          │ REST (JSON)
                          ┌───────────────▼──────────────────────┐
                          │   Go Backend API (Gin)                │
                          │   Clean Architecture, JWT auth        │
                          │   port 8080                           │
                          └───────────┬───────────┬──────────────┘
                                      │           │
                     ┌────────────────▼───┐    ┌──▼───────────────────────┐
                     │  PostgreSQL 16      │    │  Python ML Service        │
                     │  6 таблиц           │    │  FastAPI + PyTorch        │
                     │  port 5432          │    │  port 8000                │
                     └────────────────────┘    │                           │
                                               │  ┌─────────────────────┐  │
                                               │  │ Model 1: ResNet50   │  │
                                               │  │ chest vs bone       │  │
                                               │  ├─────────────────────┤  │
                                               │  │ Model 2: DenseNet121│  │
                                               │  │ 14 chest pathologies│  │
                                               │  ├─────────────────────┤  │
                                               │  │ Model 3: DenseNet169│  │
                                               │  │ bone part + abnormal│  │
                                               │  ├─────────────────────┤  │
                                               │  │ Grad-CAM (jet cmap) │  │
                                               │  └─────────────────────┘  │
                                               └──────────────────────────┘
```

**Docker Compose** запускает 4 сервиса: `postgres`, `backend`, `ml-service`, `frontend`.

---

### Структура проекта

```
Medical_ai/
├── backend/                         # Go API — Clean Architecture
│   ├── cmd/api/main.go              # Точка входа
│   ├── internal/
│   │   ├── config/config.go         # Конфигурация из .env
│   │   ├── domain/                  # Доменные модели и интерфейсы
│   │   │   ├── user.go
│   │   │   ├── patient.go
│   │   │   ├── medical_image.go
│   │   │   ├── analysis.go          # AnalysisResult, Finding, Classification
│   │   │   ├── repository.go        # Интерфейсы репозиториев
│   │   │   └── usecase.go           # Интерфейсы use case
│   │   ├── repository/              # SQL-реализация репозиториев
│   │   ├── usecase/                 # Бизнес-логика (HTTP-клиент к ML)
│   │   ├── handler/                 # HTTP-обработчики (Gin)
│   │   └── middleware/              # JWT + CORS
│   ├── pkg/database/
│   │   ├── postgres.go              # Подключение к PostgreSQL
│   │   └── migrations/
│   │       ├── init.sql             # Полная схема БД
│   │       └── seed.sql             # Тестовые данные
│   └── uploads/                     # Загруженные снимки
│
├── ml-service/                      # Python ML-сервис
│   ├── app/
│   │   ├── main.py                  # FastAPI, lifespan — загрузка моделей
│   │   ├── config.py                # Pydantic Settings (ML_*)
│   │   ├── models/
│   │   │   ├── type_classifier.py   # ResNet50
│   │   │   ├── chest_pathology.py   # DenseNet121 + Grad-CAM
│   │   │   └── bone_pathology.py    # DenseNet169 multi-task + Grad-CAM
│   │   ├── services/pipeline.py     # Оркестрация всего pipeline
│   │   └── utils/gradcam.py         # Grad-CAM (Selvaraju et al. 2017)
│   ├── model_weights/               # .pth веса (Docker volume)
│   └── requirements.txt
│
├── notebooks/                       # Jupyter ноутбуки обучения (Kaggle GPU)
│   ├── 01-type-classifier.ipynb
│   ├── 02-chest-pathology-detector-light(1).ipynb
│   ├── 03-bone-pathology.ipynb
│   └── training_artifacts/          # Метрики, графики, веса
│
├── frontend/                        # React SPA
│   └── src/
│       ├── pages/                   # Dashboard, Patients, Analysis, ...
│       ├── components/              # UI, layout, analysis
│       ├── api/                     # Axios клиенты
│       ├── store/                   # Zustand (auth)
│       └── types/                   # TypeScript типы
│
├── docker-compose.yml
├── START.sh / STOP.sh
└── seed_demo_data.py
```

---

## Технологический стек

### Backend (Go)
| Технология | Версия | Назначение |
|---|---|---|
| Go | 1.21+ | Основной язык |
| Gin | 1.10.0 | HTTP-фреймворк |
| PostgreSQL | 16 | СУБД |
| golang-jwt | v5 | JWT аутентификация |
| bcrypt | stdlib | Хеширование паролей |
| google/uuid | 1.6.0 | UUID генерация |
| godotenv | 1.5.1 | .env конфигурация |
| lib/pq | 1.10.9 | PostgreSQL драйвер |

### ML-сервис (Python)
| Технология | Версия | Назначение |
|---|---|---|
| FastAPI | 0.115.0 | HTTP-сервер инференса |
| PyTorch | 2.1.2 | Deep Learning |
| torchvision | 0.16.2 | Предобученные модели |
| Pillow | 10.4.0 | Загрузка изображений |
| NumPy | 1.26.4 | Тензорные операции |
| OpenCV (headless) | 4.10.0 | Grad-CAM overlay |
| pydantic-settings | 2.5.0 | Конфигурация |
| uvicorn | 0.30.0 | ASGI-сервер |

### Frontend (React)
| Технология | Версия | Назначение |
|---|---|---|
| React | 18.2 | UI фреймворк |
| TypeScript | 5.3 | Типизация |
| Vite (rolldown) | 7.2.5 | Сборщик |
| Ant Design | 5.29 | Компонентная библиотека |
| Recharts | 2.15 | Графики статистики |
| Zustand | 4.5 | State management |
| Axios | 1.13 | HTTP-клиент |
| react-zoom-pan-pinch | 3.7 | Интерактивный просмотр снимков |
| date-fns | 4.1 | Работа с датами |

---

## База данных

PostgreSQL 16. Схема создаётся автоматически из `backend/pkg/database/migrations/init.sql` при первом запуске через Docker (подключается как `initdb` скрипт).

### Схема таблиц

#### `users` — пользователи системы

```sql
CREATE TABLE users (
    id            TEXT PRIMARY KEY,          -- UUID
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,             -- bcrypt
    name          TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'doctor',  -- doctor | nurse | admin
    created_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
```

#### `patients` — пациенты

```sql
CREATE TABLE patients (
    id                    TEXT PRIMARY KEY,
    full_name             TEXT NOT NULL,
    date_of_birth         DATE NOT NULL,
    gender                TEXT NOT NULL,
    medical_record_number TEXT UNIQUE NOT NULL,  -- номер карты
    phone                 TEXT,
    email                 TEXT,
    address               TEXT,
    last_visit            TIMESTAMP,
    status                TEXT NOT NULL DEFAULT 'active',  -- active | inactive
    photo_url             TEXT,
    created_at            TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_patients_full_name ON patients(full_name);
CREATE INDEX idx_patients_status ON patients(status);
CREATE INDEX idx_patients_medical_record_number ON patients(medical_record_number);
```

#### `medical_images` — загруженные снимки

```sql
CREATE TABLE medical_images (
    id          TEXT PRIMARY KEY,
    patient_id  TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    file_name   TEXT NOT NULL,
    file_path   TEXT NOT NULL,          -- относительный путь в uploads/
    file_size   INTEGER NOT NULL,       -- байт
    mime_type   TEXT NOT NULL,          -- image/jpeg | image/png
    image_type  TEXT NOT NULL DEFAULT 'xray',
    description TEXT,
    uploaded_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_medical_images_patient_id ON medical_images(patient_id);
CREATE INDEX idx_medical_images_uploaded_by ON medical_images(uploaded_by);
```

#### `analysis_results` — результаты AI-анализа

```sql
CREATE TABLE analysis_results (
    id                     TEXT PRIMARY KEY,
    image_id               TEXT NOT NULL REFERENCES medical_images(id) ON DELETE CASCADE,
    patient_id             TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    image_type             TEXT NOT NULL DEFAULT '',       -- chest | bone
    overall_classification TEXT NOT NULL DEFAULT '',       -- normal | pathology
    heatmap_path           TEXT,                           -- путь к Grad-CAM PNG
    processing_time_ms     INTEGER NOT NULL DEFAULT 0,     -- время в мс
    status                 TEXT NOT NULL DEFAULT 'processing',  -- processing | completed | failed
    error_message          TEXT,
    created_at             TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_analysis_results_image_id ON analysis_results(image_id);
CREATE INDEX idx_analysis_results_patient_id ON analysis_results(patient_id);
CREATE INDEX idx_analysis_results_status ON analysis_results(status);
```

#### `analysis_findings` — обнаруженные патологии (одна строка = одна патология)

```sql
CREATE TABLE analysis_findings (
    id          TEXT PRIMARY KEY,
    analysis_id TEXT NOT NULL REFERENCES analysis_results(id) ON DELETE CASCADE,
    type        TEXT NOT NULL,                    -- Pneumonia, bone_abnormality, ...
    type_ru     TEXT NOT NULL DEFAULT '',         -- Пневмония, Аномалия кости, ...
    severity    TEXT NOT NULL DEFAULT 'low',      -- low | medium | high
    confidence  DOUBLE PRECISION NOT NULL DEFAULT 0,  -- 0..1
    description TEXT NOT NULL DEFAULT ''
);

CREATE INDEX idx_analysis_findings_analysis_id ON analysis_findings(analysis_id);
```

Логика severity для грудной клетки (из `ml-service/app/services/pipeline.py`):

| Severity | Патологии |
|---|---|
| `high` | Pneumonia, Pneumothorax, Fracture, Edema |
| `medium` | Cardiomegaly, Pleural Effusion, Consolidation, Lung Lesion, Lung Opacity |
| `low` | Atelectasis, Enlarged Cardiomediastinum, Pleural Other |

Для костей: `high` если `pathology_confidence > 0.8`, иначе `medium`.

#### `analysis_classifications` — confidence по каждому из 14 классов

```sql
CREATE TABLE analysis_classifications (
    id            TEXT PRIMARY KEY,
    analysis_id   TEXT NOT NULL REFERENCES analysis_results(id) ON DELETE CASCADE,
    class_name    TEXT NOT NULL,              -- Pneumonia, Atelectasis, ...
    class_name_ru TEXT NOT NULL DEFAULT '',   -- Пневмония, Ателектаз, ...
    confidence    DOUBLE PRECISION NOT NULL DEFAULT 0,  -- сырой скор sigmoid
    threshold     DOUBLE PRECISION NOT NULL DEFAULT 0.5, -- Youden optimal
    is_positive   BOOLEAN NOT NULL DEFAULT FALSE  -- confidence > threshold
);

CREATE INDEX idx_analysis_classifications_analysis_id ON analysis_classifications(analysis_id);
```

### Связи между таблицами (ERD)

```
users ──────────────────────── medical_images
  │ (uploaded_by)                    │
  │                                  │ (patient_id)
  │                      patients ───┤
  │                          │       │
  │                          │  analysis_results
  │                          │       │
  │                          │  ┌────┴────────────┐
  │                          └──┤ analysis_findings│
  │                             └─────────────────┘
  │                             ┌───────────────────────────┐
  │                             │ analysis_classifications   │
  │                             └───────────────────────────┘
```

---

## ML Pipeline — как всё работает

### Поток данных

```
POST /analyze (image bytes + image_id)
        │
        ▼
AnalysisPipeline.analyze()
        │
        ├─► 1. TypeClassifier.predict(image)
        │        ResNet50 → softmax → "chest" | "bone" + confidence
        │
        ├─► 2a. Если chest → ChestPathologyDetector.predict(image)
        │        DenseNet121 → sigmoid(14 выходов) → сравнение с optimal_thresholds
        │        Если detected: → GradCAM (denseblock4, top-pathology class)
        │
        └─► 2b. Если bone → BonePathologyDetector.predict(image)
                 DenseNet169 multi-task →
                   softmax(body_part_head, 7) → часть тела
                   sigmoid(pathology_head, 1) → abnormal/normal
                 Если abnormal: → GradCAM (denseblock4, pathology_head backward)
        │
        ▼
Heatmap overlay: img * 0.6 + jet_colormap(cam) * 0.4 → base64 PNG
        │
        ▼
Ответ: {image_type, classifications[], findings[], heatmap_base64, bone_result, processing_time_ms}
```

### Загрузка при старте (FastAPI lifespan)

При старте ML-сервиса все три модели загружаются в RAM один раз:

```python
# ml-service/app/main.py
type_clf = TypeClassifier(settings)       # ResNet50,    ~90 MB
chest_det = ChestPathologyDetector(settings)  # DenseNet121, ~30 MB
bone_det = BonePathologyDetector(settings)    # DenseNet169, ~57 MB
pipeline = AnalysisPipeline(type_clf, chest_det, bone_det)
```

Сервис работает на CPU по умолчанию (`ML_DEVICE=cpu`).  
Для GPU: `ML_DEVICE=cuda`.

### Нормализация (ImageNet стандарт, используется во всех 3 моделях)

```
mean = [0.485, 0.456, 0.406]
std  = [0.229, 0.224, 0.225]
```

---

## Модель 1 — Type Classifier (ResNet50)

**Задача**: бинарная классификация рентгеновского снимка — `chest` (грудная клетка) или `bone` (кости / опорно-двигательный аппарат).

### M1: Датасеты

| Датасет | Класс | Кол-во снимков |
|---|---|---|
| ChestX-ray14 (NIH) | chest (0) | 50 000 |
| MURA v1.1 (Stanford) | bone (1) | 40 009 |
| **Итого** | | **90 009** |

Данные ограничены 50 000 снимков на класс (`MAX_SAMPLES_PER_CLASS = 50000`) для балансировки.

Стратифицированный сплит: **80% train / 10% val / 10% test**.

| Сплит | Всего | chest | bone |
|---|---|---|---|
| Train | 72 007 | 40 000 | 32 007 |
| Val | 9 000 | 5 000 | 4 000 |
| Test | 9 002 | 5 000 | 4 002 |

### M1: Архитектура

```
ResNet50 (ImageNet pretrained, IMAGENET1K_V2)
  └── [замена FC-слоя]
       Dropout(p=0.3)
       Linear(2048 → 2)
       Softmax (inference)
```

Параметры: **23.5M** total, **4 098** trainable (phase 1 — только голова).

### M1: Аугментации (train)

```python
transforms.Resize(256)
transforms.RandomResizedCrop(224, scale=(0.8, 1.0))
transforms.RandomHorizontalFlip()
transforms.RandomRotation(10)
transforms.ColorJitter(brightness=0.2, contrast=0.2)
transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
```

Инференс: `Resize(256) → CenterCrop(224) → Normalize`.

### M1: Обучение — 2 фазы

| Параметр | Phase 1 (frozen, 5 эпох) | Phase 2 (unfrozen, 10 эпох) |
|---|---|---|
| Backbone | заморожен | разморожен |
| Оптимизатор | Adam | Adam |
| LR | 1e-3 | 1e-4 |
| Batch size | 128 | 128 |
| Loss | CrossEntropyLoss | CrossEntropyLoss |
| Scheduler | ReduceLROnPlateau (patience=3, factor=0.1) | ReduceLROnPlateau |
| Всего эпох | **15** | |

Loss:
```
L = CrossEntropyLoss(logits, labels)
  = -Σ y_i * log(softmax(logit_i))
```

Классы сбалансированы по размеру датасета — `pos_weight` не использовался.

### M1: Метрики на тест-сете

| Метрика | Значение |
|---|---|
| Accuracy | **99.97%** |
| AUC-ROC | **0.9999** |
| F1 (weighted) | **0.9997** |
| Test Loss | 0.0024 |
| Best Val Accuracy | 99.99% |

```
              precision    recall  f1-score  support
chest            1.00      1.00      1.00     5000
bone             1.00      1.00      1.00     4002
accuracy                             1.00     9002
```

---

## Модель 2 — Chest Pathology Detector (DenseNet121)

**Задача**: multi-label классификация — одновременное обнаружение 14 патологий грудной клетки на одном снимке (CheXpert разметка).

### M2: Датасеты

Использовались два независимых датасета из соревнования Kaggle **Grand X-Ray SLAM**:

| Датасет | Назначение | Снимков | Пациентов |
|---|---|---|---|
| Division A | Train + Val | 107 374 | 32 076 |
| Division B | Cross-institution test | 108 494 | 32 077 |

**Patient-level split** внутри Division A (утечка по пациентам исключена):

| Сплит | Снимков | Пациентов |
|---|---|---|
| Train | 91 223 | 27 264 |
| Val | 16 151 | 4 812 |
| Cross-test (Div B) | 108 494 | 32 077 |

Разбивка: `GroupShuffleSplit(test_size=0.15)` по `Patient_ID`.

### Распределение классов (Division A)

Среднее патологий на снимок: **3.53**. Датасет сильно несбалансирован.

| Патология | Pos (Div A) | Neg (Div A) | % pos | pos_weight |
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

`pos_weight` клипируется: `clip(neg/pos, min=1.0, max=10.0)`.

### M2: Архитектура

```
DenseNet121 (ImageNet pretrained, IMAGENET1K_V1)
  └── [замена classifier]
       Dropout(p=0.3)
       Linear(1024 → 14)
       Sigmoid (inference, по каждому классу отдельно)
```

Параметры: **7.0M** total.  
Grad-CAM: `model.features.denseblock4` (последний dense block).

### M2: Аугментации (train, albumentations)

```python
A.RandomResizedCrop(size=(512, 512), scale=(0.8, 1.0), ratio=(0.9, 1.1))
A.HorizontalFlip(p=0.5)
A.Rotate(limit=15, p=0.3)
A.ShiftScaleRotate(shift_limit=0.05, scale_limit=0.1, rotate_limit=0, p=0.3)
A.CLAHE(clip_limit=4.0, tile_grid_size=(8, 8), p=0.3)
A.ColorJitter(brightness=0.15, contrast=0.15, saturation=0.1, hue=0.02, p=0.3)
A.OneOf([ElasticTransform(alpha=1, sigma=50), GridDistortion(num_steps=5, distort_limit=0.1)], p=0.15)
A.GaussNoise(var_limit=(5, 25), p=0.2)
A.Normalize(mean=MEAN, std=STD)
ToTensorV2()
```

**TTA** (Test-Time Augmentation, 4 варианта): оригинал, горизонтальный флип, поворот ±5°, яркость/контраст.

### Loss функция — Focal Loss с pos_weight

```python
class FocalLoss(nn.Module):
    def __init__(self, alpha=0.25, gamma=2.0, pos_weight=None):
        ...
    def forward(self, logits, targets):
        bce = F.binary_cross_entropy_with_logits(
            logits, targets, reduction='none', pos_weight=self.pos_weight
        )
        pt = torch.exp(-bce)
        focal = self.alpha * (1 - pt) ** self.gamma * bce
        return focal.mean()
```

Параметры: `alpha=0.25`, `gamma=2.0`.  
`pos_weight` — тензор из 14 значений (см. таблицу распределения выше).  
Focal Loss штрафует лёгкие примеры (`pt → 1` → вес → 0) и фокусируется на трудных.

### Обучение — 2 фазы с Mixup

| Параметр | Phase 1 (frozen, 5 эпох) | Phase 2 (unfrozen, 15 эпох) |
|---|---|---|
| Backbone | заморожен | разморожен (differential LR) |
| Оптимизатор | AdamW | AdamW |
| LR (backbone) | 1e-3 | **1e-5** |
| LR (classifier head) | 1e-3 | **1e-4** |
| Weight decay | 1e-5 | 1e-5 |
| Scheduler Phase 1 | CosineAnnealingLR (T_max=5, eta_min=1e-5) | — |
| Scheduler Phase 2 | — | ReduceLROnPlateau (patience=3, factor=0.5) |
| Batch size | 32 | 32 |
| Grad clip | 1.0 | 1.0 |
| Mixup alpha | нет | **0.2** (p=0.5) |
| AMP | GradScaler('cuda') | GradScaler('cuda') |
| Grad-CAM в TensorBoard | нет | каждые 5 эпох |
| Early stopping | нет | patience=5 |
| Всего эпох | **20** | |

**Mixup** применяется с вероятностью 0.5 на Phase 2:
```
λ ~ Beta(0.2, 0.2)
mixed_x = λ*x_i + (1-λ)*x_j
loss = λ*Loss(pred, y_i) + (1-λ)*Loss(pred, y_j)
```

**Дифференциальный LR**: backbone получает LR в 10× меньше, чем head — стандарт для fine-tuning предобученных сетей.

### Оптимальные пороги (Youden's J statistic)

Пороги подобраны по `argmax(TPR - FPR)` на val-сете Division A. Используются вместо дефолтного 0.5.

| Патология | Порог | TPR | Specificity |
|---|---|---|---|
| Atelectasis | 0.5400 | 0.820 | 0.826 |
| Cardiomegaly | 0.5879 | 0.863 | 0.854 |
| Consolidation | 0.5840 | 0.866 | 0.864 |
| Edema | 0.5825 | 0.868 | 0.845 |
| Enlarged Cardiomediastinum | 0.5742 | 0.932 | 0.894 |
| Fracture | 0.5938 | 0.896 | 0.801 |
| Lung Lesion | 0.5112 | 0.755 | 0.757 |
| Lung Opacity | 0.5269 | 0.754 | 0.912 |
| No Finding | 0.5908 | 0.847 | 0.799 |
| Pleural Effusion | 0.5532 | 0.865 | 0.805 |
| Pleural Other | 0.5586 | 0.761 | 0.837 |
| Pneumonia | 0.5801 | 0.811 | 0.805 |
| Pneumothorax | 0.5859 | 0.815 | 0.836 |
| Support Devices | 0.5562 | 0.916 | 0.886 |
| **Средний** | **0.566** | | |

### Метрики на тест-сетах

**AUC-ROC по классам:**

| Патология | Div A (val) | Div B (cross-inst) | Δ |
|---|---|---|---|
| Enlarged Cardiomediastinum | 0.9715 | 0.9736 | +0.0021 |
| Support Devices | 0.9619 | 0.9645 | +0.0026 |
| Cardiomegaly | 0.9346 | 0.9364 | +0.0018 |
| Edema | 0.9328 | 0.9366 | +0.0039 |
| Consolidation | 0.9325 | 0.9350 | +0.0025 |
| Fracture | 0.9264 | 0.9284 | +0.0020 |
| Atelectasis | 0.9026 | 0.9132 | +0.0107 |
| No Finding | 0.9010 | 0.9068 | +0.0058 |
| Lung Opacity | 0.9009 | 0.9035 | +0.0026 |
| Pleural Effusion | 0.9098 | 0.9143 | +0.0045 |
| Pneumothorax | 0.8987 | 0.8951 | −0.0036 |
| Pleural Other | 0.8827 | 0.8790 | −0.0038 |
| Pneumonia | 0.8881 | 0.8942 | +0.0060 |
| Lung Lesion | 0.8345 | 0.8470 | +0.0124 |
| **MEAN** | **0.9127** | **0.9163** | **+0.0035** |

Модель **лучше** обобщается на Division B, чем на val-сете Division A (Δ = +0.0035) — свидетельство отсутствия переобучения.

**Classification report (val, optimal thresholds):**

| Патология | Precision | Recall | F1 | Support |
|---|---|---|---|---|
| Lung Opacity | 0.875 | 0.754 | 0.810 | 7 281 |
| Enlarged Cardiomediastinum | 0.824 | 0.932 | 0.875 | 5 600 |
| Support Devices | 0.811 | 0.916 | 0.860 | 5 611 |
| Cardiomegaly | 0.735 | 0.863 | 0.794 | 5 163 |
| Consolidation | 0.702 | 0.866 | 0.775 | 4 351 |
| Atelectasis | 0.726 | 0.820 | 0.770 | 5 810 |
| Pleural Effusion | 0.670 | 0.865 | 0.755 | 5 079 |
| No Finding | 0.652 | 0.847 | 0.737 | 4 977 |
| Edema | 0.643 | 0.868 | 0.739 | 3 931 |
| Fracture | 0.421 | 0.896 | 0.573 | 2 244 |
| Pneumonia | 0.392 | 0.811 | 0.529 | 2 166 |
| Pneumothorax | 0.326 | 0.815 | 0.465 | 1 434 |
| Lung Lesion | 0.280 | 0.755 | 0.409 | 1 799 |
| Pleural Other | 0.240 | 0.761 | 0.365 | 1 024 |
| **micro avg** | **0.629** | **0.849** | **0.723** | 56 470 |

Низкая precision у редких классов (Pleural Other, Pneumothorax, Lung Lesion) — следствие сильного дисбаланса и высокого recall-приоритета (медицинская задача: пропустить патологию хуже, чем ложная тревога).

---

## Модель 3 — Bone Pathology Detector (DenseNet169)

**Задача**: multi-task — одновременно определить часть тела (7 классов) и наличие патологии (binary).

### M3: Датасеты

| Датасет | Источник | Кол-во снимков | Особенности |
|---|---|---|---|
| MURA v1.1 (Stanford) | Kaggle | ~40 000 | разметка: normal/abnormal + часть тела |
| FracAtlas | Kaggle | ~4 000 | только abnormal, mixed body parts |
| **Итого** | | **~44 000** | |

MURA структура: `train/XR_ELBOW/patient00001/study1_positive/*.png` — метка берётся из имени папки (`positive` / `negative`).

FracAtlas — все снимки аномальные, `body_part_idx = -1` (исключены из body part loss).

**Patient-level split**:

- Train: MURA train + все FracAtlas
- Val: первая половина MURA valid (по пациентам)
- Test: вторая половина MURA valid

| Сплит | Снимков |
|---|---|
| Train | 37 529 |
| Val | 1 632 |
| Test | 1 565 |

### Распределение по частям тела (MURA)

| Часть тела | EN | RU |
|---|---|---|
| elbow | Локоть | ~7 000 снимков |
| finger | Палец | ~5 000 снимков |
| forearm | Предплечье | ~2 000 снимков |
| hand | Кисть | ~5 500 снимков |
| humerus | Плечевая кость | ~2 500 снимков |
| shoulder | Плечо | ~8 000 снимков |
| wrist | Запястье | ~10 000 снимков |

Баланс normal/abnormal: ~50/50 в каждой части тела.

### pos_weight для BCE (pathology head)

```python
n_normal   = (train_df['label'] == 0).sum()
n_abnormal = (train_df['label'] == 1).sum()
pos_weight = n_normal / n_abnormal  # ≈ 1.0 (датасет сбалансирован)
```

### Архитектура (multi-task)

```
DenseNet169 (ImageNet pretrained, IMAGENET1K_V1)
  └── features (backbone, 1664 features out)
       AdaptiveAvgPool2d(1) + flatten

  ├── body_part_head:
  │    Linear(1664 → 512)
  │    ReLU()
  │    Dropout(0.3)
  │    Linear(512 → 7)          ← softmax при inference
  │
  └── pathology_head:
       Linear(1664 → 256)
       ReLU()
       Dropout(0.3)
       Linear(256 → 1)          ← sigmoid при inference
```

Grad-CAM: `model.features.denseblock4`.

### M3: Аугментации (train, albumentations)

```python
A.RandomResizedCrop(size=(512, 512), scale=(0.8, 1.0))
A.HorizontalFlip(p=0.5)
A.Rotate(limit=15, p=0.3)
A.RandomBrightnessContrast(brightness_limit=0.15, contrast_limit=0.15, p=0.3)
A.CLAHE(clip_limit=4.0, p=0.2)
A.ShiftScaleRotate(shift_limit=0.05, scale_limit=0.1, rotate_limit=0, p=0.3)
A.GaussNoise(var_limit=(5, 25), p=0.2)
A.Normalize(mean=MEAN, std=STD)
ToTensorV2()
```

### Loss — комбинированный (CE + BCE)

```python
BODY_PART_LOSS_W = 0.3   # вес части тела
PATHOLOGY_LOSS_W = 0.7   # вес патологии (приоритет)

ce_criterion  = nn.CrossEntropyLoss()
bce_criterion = nn.BCEWithLogitsLoss(pos_weight=pos_weight_tensor)

def combined_loss(bp_logits, path_logits, bp_targets, path_targets):
    path_loss = bce_criterion(path_logits.squeeze(1), path_targets)

    valid_mask = bp_targets >= 0   # FracAtlas (-1) исключён
    if valid_mask.sum() > 0:
        bp_loss = ce_criterion(bp_logits[valid_mask], bp_targets[valid_mask])
    else:
        bp_loss = torch.tensor(0.0)

    return 0.7 * path_loss + 0.3 * bp_loss
```

FracAtlas снимки не участвуют в body_part loss, только в pathology loss.

### M3: Обучение — 2 фазы

| Параметр | Phase 1 (frozen, 5 эпох) | Phase 2 (unfrozen, 15 эпох) |
|---|---|---|
| Backbone | заморожен | разморожен |
| Оптимизатор | AdamW | AdamW |
| LR | 1e-3 | backbone: 1e-5 / head: 1e-4 |
| Weight decay | 1e-4 | 1e-4 |
| Scheduler Phase 1 | CosineAnnealingLR | — |
| Scheduler Phase 2 | — | ReduceLROnPlateau (patience=3, factor=0.1) |
| Batch size | 16 | 16 |
| Grad clip | 1.0 | 1.0 |
| AMP | GradScaler('cuda') | GradScaler('cuda') |
| Early stopping | нет | patience=7 |
| Mixup | нет | нет |
| Всего эпох | **20** | |

Batch size 16 (вдвое меньше, чем у Chest) — изображения 512×512 + два head занимают больше VRAM.

### Оптимальный порог патологии

Подобран через ROC/Youden's J на val-сете: **`threshold = 0.5317`**

### M3: Метрики на тест-сете

| Метрика | Значение |
|---|---|
| Pathology AUC-ROC | **0.8924** |
| Pathology Accuracy | 82.30% |
| Sensitivity (Recall) | 79.76% |
| Specificity | 84.59% |
| Body Part Accuracy | **97.00%** |
| Optimal Threshold | 0.5317 |

**Per body part AUC:**

| Часть тела | AUC |
|---|---|
| Elbow (Локоть) | 0.9569 |
| Wrist (Запястье) | 0.9018 |
| Humerus (Плечо) | 0.9386 |
| Forearm (Предплечье) | 0.8780 |
| Shoulder (Плечевая) | 0.8809 |
| Hand (Кисть) | 0.8624 |
| Finger (Палец) | 0.8528 |

**Classification report (pathology, test):**

| Класс | Precision | Recall | F1 | Support |
|---|---|---|---|---|
| Normal | 0.824 | 0.858 | 0.841 | 824 |
| Abnormal | 0.835 | 0.796 | 0.815 | 741 |
| **Accuracy** | | | **0.829** | 1 565 |

---

## Grad-CAM визуализация

Реализован по статье: *Selvaraju et al. "Grad-CAM: Visual Explanations from Deep Networks via Gradient-based Localization." ICCV 2017.*

### Алгоритм

```python
# 1. Forward pass
output = model(input_tensor)

# 2. Backward pass от целевого класса
output[0, class_idx].backward()

# 3. Глобальное усреднение градиентов по пространственным измерениям
weights = gradients.mean(dim=[2, 3], keepdim=True)  # (1, C, 1, 1)

# 4. Взвешенная сумма activation maps
cam = (weights * activations).sum(dim=1, keepdim=True)  # (1, 1, H, W)
cam = F.relu(cam)  # только положительный вклад

# 5. Нормализация → ресайз до размера входа
cam = (cam - cam.min()) / (cam.max() + ε)
cam = F.interpolate(cam, size=input_shape, mode='bilinear')
```

### Целевые слои

| Модель | Target layer |
|---|---|
| ChestPathologyDetector | `model.features.denseblock4` |
| BonePathologyDetector | `model.features.denseblock4` |

### Overlay

```python
# alpha = 0.4 для тепловой карты
heatmap_color = cv2.applyColorMap(uint8(cam * 255), cv2.COLORMAP_JET)
overlay = img_array * 0.6 + heatmap_color * 0.4
```

Для грудной клетки: Grad-CAM берётся для класса с наибольшим confidence среди обнаруженных патологий.  
Для костей: backward от `pathology_head` (бинарный выход, index 0).

---

## Инструкция по запуску

### Требования
- Docker + docker-compose
- Веса моделей в `ml-service/model_weights/`:
  - `type_classifier.pth` (~90 MB)
  - `chest_pathology.pth` (~30 MB)
  - `bone_pathology.pth` (~57 MB)
  - `optimal_thresholds.json`
  - `bone_config.json`

### Docker (рекомендуется)

```bash
# Клонировать репозиторий
git clone <repo-url>
cd Medical_ai

# Убедиться в наличии весов
ls ml-service/model_weights/*.pth

# Запустить 4 сервиса
docker-compose up --build

# Открыть http://localhost:3000
```

### Разработка без Docker

```bash
# 1. База данных
psql -U postgres -c "CREATE DATABASE medical_ai;"
psql -U postgres -d medical_ai -f backend/pkg/database/migrations/init.sql

# 2. Backend (Go)
cd backend && cp .env.example .env
go mod download
go build -o bin/server ./cmd/api && ./bin/server

# 3. ML-сервис (Python)
cd ml-service
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000

# 4. Frontend
cd frontend && npm install && npm run dev
```

### Переменные окружения

**Backend** (`backend/.env`):

| Переменная | По умолчанию | Описание |
|---|---|---|
| `DB_HOST` | localhost | PostgreSQL host |
| `DB_PORT` | 5432 | PostgreSQL port |
| `DB_USER` | postgres | Пользователь БД |
| `DB_PASSWORD` | postgres | Пароль |
| `DB_NAME` | medical_ai | Имя базы |
| `ML_SERVICE_URL` | http://localhost:8000 | URL ML-сервиса |
| `JWT_SECRET` | — | Секрет для JWT |
| `CORS_ALLOWED_ORIGINS` | http://localhost:3000 | CORS |

**ML-сервис** (переменные с префиксом `ML_`):

| Переменная | По умолчанию | Описание |
|---|---|---|
| `ML_MODEL_DIR` | ./model_weights | Путь к весам |
| `ML_DEVICE` | cpu | cpu или cuda |
| `ML_TYPE_CLASSIFIER_PATH` | type_classifier.pth | Файл модели 1 |
| `ML_CHEST_PATHOLOGY_PATH` | chest_pathology.pth | Файл модели 2 |
| `ML_BONE_PATHOLOGY_PATH` | bone_pathology.pth | Файл модели 3 |
| `ML_LOG_LEVEL` | info | Уровень логирования |

---

## API Reference

### Authentication

```
POST /api/auth/register    Регистрация нового пользователя
POST /api/auth/login       Вход (возвращает JWT)
GET  /api/auth/me          Данные текущего пользователя (JWT required)
```

### Patients (JWT required)

```
GET    /api/patients          Список пациентов (фильтрация, поиск)
POST   /api/patients          Создать пациента
GET    /api/patients/:id      Данные пациента
PUT    /api/patients/:id      Обновить пациента
DELETE /api/patients/:id      Удалить пациента
```

### Medical Images (JWT required)

```
POST   /api/upload                     Загрузить изображение (multipart)
GET    /api/upload/patient/:patientId  Список изображений пациента
GET    /api/upload/image/:id           Получить файл (статика)
DELETE /api/upload/image/:id           Удалить изображение
```

### Analysis (JWT required)

```
POST   /api/analysis/analyze             Запустить AI-анализ (image_id в теле)
GET    /api/analysis/stats               Статистика Dashboard
GET    /api/analysis/all                 Все анализы
GET    /api/analysis/image/:imageId      Анализ по ID изображения
GET    /api/analysis/patient/:patientId  Анализы пациента
GET    /api/analysis/heatmap/:id         Grad-CAM PNG файл
GET    /api/analysis/:id                 Конкретный результат
```

### ML Service (внутренний, порт 8000)

```
POST  /analyze   Принимает {image_base64, image_id}, возвращает полный результат
GET   /health    Статус: {"status": "healthy", "models_loaded": true}
```

---

## Метрики и результаты

### Сводная таблица моделей

| Модель | Архитектура | Датасет | Train | Val/Test | AUC / Accuracy |
|---|---|---|---|---|---|
| Type Classifier | ResNet50 | ChestX-ray14 + MURA | 72 007 | 9 002 | Acc **99.97%**, AUC **0.9999** |
| Chest Pathology | DenseNet121 | CheXpert Div A+B | 91 223 | 16 151 / 108 494 | Mean AUC **0.9127** (cross: **0.9163**) |
| Bone Pathology | DenseNet169 (multi-task) | MURA + FracAtlas | 37 529 | 1 565 | Pathology AUC **0.8924**, Body Part Acc **97%** |

### Обучение

Все три модели обучены на **Kaggle** с GPU **Tesla P100-PCIE-16GB** (16 GB VRAM).

| Параметр | Type Classifier | Chest Pathology | Bone Pathology |
|---|---|---|---|
| Эпох | 15 | 20 | 20 |
| Batch size | 128 | 32 | 16 |
| Image size | 224 | 512 | 512 |
| Loss | CrossEntropy | Focal (α=0.25, γ=2.0) + pos_weight | BCE + CrossEntropy (0.7/0.3) |
| Optimizer | Adam | AdamW | AdamW |
| Scheduler | ReduceLROnPlateau | CosineAnnealingLR → ReduceLROnPlateau | CosineAnnealingLR → ReduceLROnPlateau |
| AMP | нет | GradScaler('cuda') | GradScaler('cuda') |
| Mixup | нет | alpha=0.2 (Phase 2) | нет |

### TensorBoard

```bash
tensorboard --logdir notebooks/training_artifacts/ --port 6006
```

Логируется: loss (train/val), AUC, LR, Grad-CAM примеры, PR-кривые, confusion matrix, гиперпараметры.

### Демо-данные

```bash
./seed_demo_data.sh    # Заполнить БД тестовыми пациентами и снимками
```

Тестовый аккаунт: `doctor@test.com` / `password123`

---

## Диагностические пороги и severity

### Грудная клетка — severity map

| Патология | RU | AUC | Порог | Severity |
|---|---|---|---|---|
| Pneumonia | Пневмония | 0.888 | 0.580 | **high** |
| Pneumothorax | Пневмоторакс | 0.899 | 0.586 | **high** |
| Fracture | Перелом | 0.926 | 0.594 | **high** |
| Edema | Отёк лёгких | 0.933 | 0.583 | **high** |
| Cardiomegaly | Кардиомегалия | 0.935 | 0.588 | medium |
| Pleural Effusion | Плевральный выпот | 0.910 | 0.553 | medium |
| Consolidation | Консолидация | 0.932 | 0.584 | medium |
| Lung Lesion | Образование в лёгком | 0.835 | 0.511 | medium |
| Lung Opacity | Затемнение в лёгком | 0.901 | 0.527 | medium |
| Atelectasis | Ателектаз | 0.903 | 0.540 | low |
| Enlarged Cardiomediastinum | Расширение средостения | 0.971 | 0.574 | low |
| Pleural Other | Другая патология плевры | 0.883 | 0.559 | low |
| No Finding | Норма | 0.901 | 0.591 | — |
| Support Devices | Медицинские устройства | 0.962 | 0.556 | — |

### Кости — severity

- `pathology_confidence > 0.80` → severity **high**
- `pathology_confidence ≤ 0.80` → severity **medium**
- Порог детекции: `0.5317` (Youden's J)

---

> **Важно:** AI-анализ предназначен исключительно для вспомогательной диагностики и не заменяет заключение квалифицированного врача. Все результаты требуют подтверждения медицинским специалистом.
