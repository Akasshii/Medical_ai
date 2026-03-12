# План: Medical AI — Полноценная система анализа рентгеновских снимков (ВКР)

## Прогресс выполнения

| Фаза | Описание | Статус | Ветка Git |
|------|----------|--------|-----------|
| Фаза 0 | Баг-фиксы и чистка | ✅ ГОТОВО | `main` |
| Фаза 1 | Обучение 3 ML-моделей (Kaggle) | ✅ ГОТОВО | `main` |
| Фаза 2 | ML-сервис (Python FastAPI) | ⬜ НЕ НАЧАТО | `feature/ml-service` |
| Фаза 3 | Расширение Go-бэкенда (analysis) | ⬜ НЕ НАЧАТО | `feature/analysis-backend` |
| Фаза 4 | Фронтенд (реальные данные) | ⬜ НЕ НАЧАТО | `feature/analysis-frontend` |
| Фаза 5 | Docker-compose | ⬜ НЕ НАЧАТО | `feature/docker` |

### Результаты обучения моделей

| Модель | Архитектура | Метрика | Таргет | Факт |
|--------|-------------|---------|--------|------|
| Type Classifier | ResNet50 | Accuracy | > 98% | **99.97%** |
| Chest Pathology | DenseNet121 | Mean AUC | > 0.80 | **0.9127** |
| Bone Pathology | DenseNet169 | Pathology AUC | > 0.85 | **0.8924** |

### Расположение весов моделей

| Модель | Размер | Путь |
|--------|--------|------|
| type_classifier.pth | 90MB | `notebooks/training_artifacts/type_classifier/model/type_classifier.pth` |
| chest_pathology.pth | 27MB | `notebooks/training_artifacts/chest_pathology/second_checpoint/model/checkpoint_best.pth` |
| bone_pathology.pth | 53MB | `notebooks/training_artifacts/bone_pathology/model/bone_pathology.pth` |

> Все веса — raw `state_dict()`, формат загрузки: `model.load_state_dict(torch.load(path))`

## Git Workflow

Каждый этап/фича разрабатывается в отдельной ветке и мержится в `main` через PR:

```
main
 ├── feature/ml-service          ← Фаза 2: Python FastAPI микросервис
 ├── feature/analysis-backend    ← Фаза 3: Go-бэкенд, analysis layer
 ├── feature/analysis-frontend   ← Фаза 4: React, реальные данные
 └── feature/docker              ← Фаза 5: docker-compose
```

**Порядок:**
1. `git checkout -b feature/ml-service` → разработка → PR → merge в main
2. `git checkout -b feature/analysis-backend` (от main) → разработка → PR → merge
3. `git checkout -b feature/analysis-frontend` (от main) → разработка → PR → merge
4. `git checkout -b feature/docker` (от main) → разработка → PR → merge

## Контекст

Проект Medical AI — медицинская информационная система (Go + React + Python + PostgreSQL). Для защиты ВКР нужно:
- ~~Обучить 3 ML-модели~~ ✅ Обучены, метрики выше таргетов
- ~~Баг-фиксы и чистка~~ ✅ Выполнено
- Создать Python-микросервис для инференса
- Расширить Go-бэкенд новыми эндпоинтами анализа
- Переписать фронтенд на реальные данные с визуализацией (хитмапы)
- Собрать всё в docker-compose для демо на защите

### Каскадный pipeline анализа

```
Рентген-снимок
  |
[Модель 1: ResNet50] --> chest / bone
  |                          |
  chest                      bone
  |                          |
[Модель 2: DenseNet121]    [Модель 3: DenseNet169]
  14 патологий лёгких        часть тела + normal/abnormal
  |                          |
  Grad-CAM хитмап            Grad-CAM хитмап
  |                          |
  Врач видит подсветку       Врач видит подсветку
```

Grad-CAM — это не отдельная модель, а техника визуализации, которая цепляется к последнему свёрточному слою классификатора и показывает **где именно** модель обнаружила патологию. Дополнительного обучения не требует.

---

## Итоговая структура проекта

```
Medical_ai/
├── backend/                          # Go API (уже есть, расширяем)
│   ├── cmd/api/main.go
│   ├── internal/
│   │   ├── config/config.go          # + ML_SERVICE_URL, ML_SERVICE_TIMEOUT
│   │   ├── domain/
│   │   │   ├── user.go
│   │   │   ├── patient.go
│   │   │   ├── medical_image.go
│   │   │   ├── analysis.go           # НОВЫЙ — сущности анализа
│   │   │   ├── repository.go         # + интерфейсы анализа
│   │   │   └── usecase.go            # + интерфейсы анализа
│   │   ├── handler/
│   │   │   ├── auth_handler.go
│   │   │   ├── patient_handler.go
│   │   │   ├── upload_handler.go     # ФИКС: UUID для имён файлов
│   │   │   └── analysis_handler.go   # НОВЫЙ — 7 эндпоинтов
│   │   ├── usecase/
│   │   │   ├── auth_usecase.go       # ФИКС: UUID вместо UnixNano
│   │   │   ├── patient_usecase.go    # ФИКС: UUID вместо UnixNano
│   │   │   ├── medical_image_usecase.go # ФИКС: UUID
│   │   │   └── analysis_usecase.go   # НОВЫЙ — HTTP-клиент к ML-сервису
│   │   ├── repository/
│   │   │   ├── user_repository.go
│   │   │   ├── patient_repository.go
│   │   │   ├── medical_image_repository.go
│   │   │   └── analysis_repository.go # НОВЫЙ — 3 таблицы
│   │   └── middleware/
│   ├── pkg/
│   │   ├── database/
│   │   │   ├── migrations/init.sql   # + таблицы анализа
│   │   │   ├── postgres.go
│   │   │   └── migrate.go
│   │   └── jwt/
│   ├── Dockerfile
│   └── go.mod
│
├── ml-service/                       # НОВЫЙ — Python FastAPI микросервис
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                   # FastAPI, загрузка моделей при старте
│   │   ├── config.py                 # Pydantic Settings
│   │   ├── routers/
│   │   │   ├── __init__.py
│   │   │   ├── analysis.py           # POST /analyze
│   │   │   └── health.py             # GET /health
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── type_classifier.py    # Модель 1: ResNet50 chest/bone
│   │   │   ├── chest_pathology.py   # Модель 2: DenseNet121 патологии лёгких + Grad-CAM
│   │   │   └── bone_pathology.py    # Модель 3: DenseNet169 патологии костей + Grad-CAM
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── pipeline.py           # Оркестрация: тип → патологии → Grad-CAM
│   │   │   ├── preprocessing.py      # Ресайз, нормализация
│   │   │   └── postprocessing.py     # Хитмап overlay
│   │   └── utils/
│   │       ├── __init__.py
│   │       ├── gradcam.py            # Grad-CAM для PyTorch
│   │       └── image_utils.py        # PIL/numpy хелперы
│   ├── model_weights/                # .pth файлы (Docker volume)
│   │   ├── type_classifier.pth
│   │   ├── chest_pathology.pth
│   │   └── bone_pathology.pth
│   ├── tests/
│   │   ├── __init__.py
│   │   ├── test_pipeline.py
│   │   └── test_preprocessing.py
│   ├── Dockerfile
│   └── requirements.txt
│
├── notebooks/                        # НОВЫЙ — обучение в Colab/Kaggle
│   ├── 01-type-classifier.ipynb      # Модель 1: chest/bone (ResNet50)
│   ├── 02_chest_pathology_detector.ipynb  # Модель 2: 14 патологий лёгких (DenseNet121)
│   ├── 03_bone_pathology.ipynb       # Модель 3: патологии костей (DenseNet169)
│   └── utils/
│       ├── dataset_utils.py
│       ├── visualization.py          # ROC-кривые, confusion matrix
│       └── metrics.py                # AUC-ROC
│
├── frontend/                         # React (уже есть, переписываем)
│   ├── src/
│   │   ├── app/
│   │   │   ├── App.tsx               # ФИКС: правильный CSS import
│   │   │   └── routes.tsx            # Без изменений
│   │   ├── api/
│   │   │   ├── axios.ts              # Без изменений
│   │   │   ├── auth.api.ts           # Без изменений
│   │   │   ├── patients.api.ts       # Без изменений
│   │   │   ├── upload.api.ts         # Без изменений
│   │   │   └── analysis.api.ts       # ПЕРЕПИСАТЬ — реальные эндпоинты
│   │   ├── types/
│   │   │   ├── api.ts                # Без изменений
│   │   │   ├── patient.ts            # Без изменений
│   │   │   ├── analysis.ts           # ПЕРЕПИСАТЬ — типы под ML-ответ
│   │   │   └── report.ts             # Без изменений
│   │   ├── store/
│   │   │   └── authStore.ts          # Без изменений
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── MainLayout.tsx
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   └── Header.tsx
│   │   │   ├── ui/
│   │   │   │   └── LoadingSpinner.tsx
│   │   │   └── medical/              # НОВАЯ ПАПКА
│   │   │       ├── XRayViewer.tsx     # Снимок + слои хитмап/сегментация/bbox
│   │   │       ├── AnalysisCard.tsx   # Карточка результата анализа
│   │   │       └── ConfidenceChart.tsx # Бары confidence по патологиям
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx          # ПЕРЕПИСАТЬ — реальные данные
│   │   │   ├── Analysis.tsx           # ПЕРЕПИСАТЬ — реальный ML
│   │   │   ├── PatientDetailNew.tsx   # ПЕРЕПИСАТЬ — таб AI-анализа
│   │   │   ├── Patients.tsx           # Без изменений
│   │   │   ├── Profile.tsx            # Без изменений
│   │   │   ├── Login.tsx              # Без изменений
│   │   │   ├── ReportsSystem.tsx      # ПЕРЕПИСАТЬ — реальные данные
│   │   │   └── ReportsPatients.tsx    # ПЕРЕПИСАТЬ — реальные данные
│   │   ├── styles/
│   │   │   └── globals.css            # ФИКС: убрать Tailwind directives
│   │   └── utils/
│   │       ├── constants.ts           # + новые константы для анализа
│   │       └── formatters.ts          # Без изменений
│   ├── Dockerfile                     # НОВЫЙ
│   ├── nginx.conf                     # НОВЫЙ
│   ├── package.json
│   └── vite.config.ts                 # + proxy /api/analysis
│
├── docker-compose.yml                 # НОВЫЙ — 4 сервиса
├── .gitignore                         # ФИКС: + backend/uploads/, .DS_Store
└── README.md                          # ОБНОВИТЬ
```

---

## ФАЗА 0: Баг-фиксы и чистка (перед новым кодом) — ✅ ВЫПОЛНЕНО

### 0.1 Критические баг-фиксы

**Файл: `backend/internal/usecase/auth_usecase.go`**
- Заменить `userID := fmt.Sprintf("%d", time.Now().UnixNano())` на `userID := uuid.New().String()`
- Добавить import `"github.com/google/uuid"` (пакет уже в go.mod)

**Файл: `backend/internal/usecase/patient_usecase.go`**
- Аналогично: `patientID := uuid.New().String()`

**Файл: `backend/internal/usecase/medical_image_usecase.go`**
- Аналогично: `imageID := uuid.New().String()`

**Файл: `backend/internal/handler/upload_handler.go` (строка 97)**
- Заменить `fileName := fmt.Sprintf("%d%s", file.Size, ext)` на `fileName := fmt.Sprintf("%s%s", uuid.New().String(), ext)`
- Добавить import `"github.com/google/uuid"`

**Файл: `backend/internal/handler/patient_handler.go`**
- В `DeletePatient`: заменить `http.StatusBadRequest` на `http.StatusNotFound` при ошибке "patient not found"

### 0.2 .gitignore

**Файл: `.gitignore`** — добавить строки:
```
backend/uploads/
.DS_Store
*.DS_Store
ml-service/model_weights/*.pth
notebooks/training_artifacts/*/tensorboard_logs/
notebooks/training_artifacts/*/model/*.pth
notebooks/training_artifacts/*/model/*.pt
```

Графики (`plots/`) и метрики (`metrics/`) — коммитим в git (маленькие, нужны для ВКР). Логи TensorBoard и веса моделей — нет (тяжёлые).

### 0.3 Удалить мёртвые файлы фронтенда

```
frontend/src/pages/PatientDetail.tsx       # старая версия, не в routes.tsx
frontend/src/pages/PatientDetail_new.tsx   # дубликат именования
frontend/src/pages/Patients_new.tsx        # дубликат
frontend/src/pages/Reports.tsx             # stub, возвращает null
frontend/src/assets/styles/global.css      # мусорный файл с красным фоном
```

### 0.4 Удалить неиспользуемые npm-зависимости

```bash
npm uninstall react-query swr react-hook-form react-hot-toast react-image-gallery @ant-design/nextjs-registry
```
Оставить `date-fns` (используется в `formatters.ts`), убрать `dayjs` — в `Patients.tsx` заменить `dayjs` на antd + `date-fns`.

### 0.5 Исправить CSS

**Файл: `frontend/src/styles/globals.css`** — убрать строки `@tailwind base/components/utilities` (Tailwind не установлен).

**Файл: `frontend/src/app/App.tsx`** — заменить import `@/assets/styles/global.css` на `@/styles/globals.css`.

### 0.6 Удалить старые миграции

Удалить папку `backend/migrations/` (старая схема с UUID primary keys, несовместима с текущей `init.sql`). Актуальная миграция — `backend/pkg/database/migrations/init.sql`.

---

## ФАЗА 1: Обучение моделей (Kaggle GPU) — ✅ ВЫПОЛНЕНО

Создать папку `notebooks/` в корне проекта.

### 1.0 Kaggle workflow: обучение → перенос артефактов в проект

Обучение проходит на **Kaggle Notebooks** (бесплатно GPU P100, 30ч/неделю). Артефакты (веса, графики, метрики, TensorBoard логи) переносятся в локальный проект.

#### Как устроен Kaggle Output

Kaggle сохраняет всё, что ноутбук записывает в `/kaggle/working/`, как **Output** ноутбука. После завершения:
- Скачать через UI: кнопка "Download All" → zip
- Скачать через API: `kaggle kernels output <username>/<kernel-name>`
- Превратить в **Kaggle Dataset** и переиспользовать в других ноутбуках

#### Структура Output в каждом ноутбуке

Каждый ноутбук пишет в `/kaggle/working/`:

```python
# В начале каждого ноутбука:
import os
OUTPUT_DIR = "/kaggle/working/training_artifacts"
EXPERIMENT = "type_classifier"  # или "chest_pathology" / "lung_segmentation"
ARTIFACT_DIR = os.path.join(OUTPUT_DIR, EXPERIMENT)
for subdir in ["plots", "metrics", "model", "tensorboard_logs"]:
    os.makedirs(f"{ARTIFACT_DIR}/{subdir}", exist_ok=True)
```

После завершения ноутбука, Kaggle Output:
```
/kaggle/working/training_artifacts/
  type_classifier/
    plots/          ← PNG графики для ВКР
    metrics/        ← JSON с метриками
    model/          ← .pth + config JSON
    tensorboard_logs/ ← TensorBoard event files
```

#### Скрипт скачивания артефактов из Kaggle

**Новый файл: `notebooks/download_kaggle_artifacts.sh`**

```bash
#!/bin/bash
# Скачивание артефактов обучения из Kaggle
# Требуется: pip install kaggle + ~/.kaggle/kaggle.json

set -e

KAGGLE_USER="${KAGGLE_USER:-your-kaggle-username}"
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ARTIFACTS_DIR="$PROJECT_ROOT/notebooks/training_artifacts"
ML_WEIGHTS_DIR="$PROJECT_ROOT/ml-service/model_weights"

echo "=== Скачивание артефактов из Kaggle ==="

# Скачать output каждого ноутбука
for notebook in "medical-ai-type-classifier:type_classifier" \
                "medical-ai-chest-pathology:chest_pathology" \
                "medical-ai-bone-pathology:bone_pathology"; do
    IFS=':' read -r kernel experiment <<< "$notebook"
    echo "Скачиваю $experiment..."
    kaggle kernels output "$KAGGLE_USER/$kernel" -p "/tmp/kaggle_$experiment"
    mkdir -p "$ARTIFACTS_DIR"
    cp -r "/tmp/kaggle_$experiment/training_artifacts/$experiment" "$ARTIFACTS_DIR/"
    echo "$experiment готов"
done

# Копировать веса моделей в ml-service
echo "Копирую веса в ml-service/model_weights/..."
mkdir -p "$ML_WEIGHTS_DIR"
cp "$ARTIFACTS_DIR/type_classifier/model/type_classifier.pth" "$ML_WEIGHTS_DIR/"
cp "$ARTIFACTS_DIR/chest_pathology/model/chest_pathology.pth" "$ML_WEIGHTS_DIR/"
cp "$ARTIFACTS_DIR/bone_pathology/model/bone_pathology.pth" "$ML_WEIGHTS_DIR/"
cp "$ARTIFACTS_DIR/chest_pathology/metrics/optimal_thresholds.json" "$ML_WEIGHTS_DIR/"
cp "$ARTIFACTS_DIR/bone_pathology/model/bone_config.json" "$ML_WEIGHTS_DIR/"

echo ""
echo "=== Готово! ==="
echo "Артефакты: $ARTIFACTS_DIR"
echo "Веса моделей: $ML_WEIGHTS_DIR"
echo "TensorBoard: tensorboard --logdir $ARTIFACTS_DIR --port 6006"
```

#### Альтернатива: ручное скачивание через Kaggle UI

1. Открыть ноутбук на Kaggle → вкладка **Output**
2. Нажать **Download All** → скачается `.zip`
3. Распаковать в `notebooks/training_artifacts/{experiment_name}/`
4. Скопировать `.pth` файлы в `ml-service/model_weights/`

#### Kaggle Datasets для чекпоинтов (если обучение не влезает в один session)

ChestX-ray14 (самая долгая модель, ~4 часа) может не влезть в один Kaggle session (12ч лимит). Решение:

1. В конце session сохранить чекпоинт:
```python
torch.save({
    "model_state_dict": model.state_dict(),
    "optimizer_state_dict": optimizer.state_dict(),
    "epoch": epoch,
    "best_auc": best_auc,
    "train_losses": train_losses,
    "val_losses": val_losses,
}, f"{ARTIFACT_DIR}/model/checkpoint_epoch{epoch}.pth")
```

2. На Kaggle: **Output → New Dataset** (превращает output в Dataset)

3. В следующем session подключить Dataset и загрузить:
```python
checkpoint = torch.load("/kaggle/input/my-checkpoint/checkpoint_epoch10.pth")
model.load_state_dict(checkpoint["model_state_dict"])
optimizer.load_state_dict(checkpoint["optimizer_state_dict"])
start_epoch = checkpoint["epoch"] + 1
best_auc = checkpoint["best_auc"]
```

#### Настройка Kaggle API (одноразово)

```bash
# 1. kaggle.com → Account → Create New API Token → скачается kaggle.json
mkdir -p ~/.kaggle
mv ~/Downloads/kaggle.json ~/.kaggle/
chmod 600 ~/.kaggle/kaggle.json
# Проверка:
kaggle datasets list --sort-by hottest
```

#### Итоговый flow обучения

```
[Kaggle Notebook]  ─── train ──→  /kaggle/working/training_artifacts/
       │                                      │
       │  (Kaggle Output — автоматически)     │
       ▼                                      ▼
[Kaggle UI / API]  ─── download ──→  notebooks/training_artifacts/
       │                                      │
       │  (download_kaggle_artifacts.sh)      │
       ▼                                      ▼
[ml-service/model_weights/]  ←── copy .pth ── notebooks/training_artifacts/*/model/
       │
       ▼
[docker-compose up]  ←── volume mount ──  ml-service/model_weights/
```

---

### 1.0.1 TensorBoard + сохранение артефактов

Все 3 ноутбука используют **TensorBoard** для логирования метрик обучения и сохраняют графики/изображения как файлы для использования в ВКР (презентация, пояснительная записка).

**Структура папки артефактов** (сохраняется в Google Drive / скачивается локально):

```
notebooks/
  01_type_classifier.ipynb
  02_chest_pathology_detector.ipynb
  03_lung_segmentation.ipynb
  utils/
    dataset_utils.py
    visualization.py
    metrics.py
    tensorboard_utils.py          # НОВЫЙ — хелперы для TensorBoard
  training_artifacts/             # Результаты обучения (git-tracked)
    type_classifier/
      tensorboard_logs/           # TensorBoard логи (.gitignore, смотреть через TB)
      plots/                      # Сохранённые графики PNG
        training_curves.png       # Loss/Accuracy по эпохам
        confusion_matrix.png      # Confusion matrix на test set
        roc_curve.png             # ROC-кривая
        misclassified_examples.png # Примеры ошибок
      metrics/                    # JSON/CSV с финальными метриками
        classification_report.json
        test_metrics.json         # {accuracy, auc, f1, precision, recall}
      model/                      # Веса модели
        type_classifier.pth
        class_mapping.json
    chest_pathology/
      tensorboard_logs/
      plots/
        training_curves.png
        per_class_auc.png         # Бары AUC по 14 классам
        roc_curves_all_classes.png # 14 ROC-кривых на одном графике
        precision_recall_curves.png
        gradcam_examples.png      # Сетка примеров Grad-CAM
        class_distribution.png    # Гистограмма дисбаланса классов
        cooccurrence_matrix.png   # Матрица co-occurrence патологий
      metrics/
        per_class_auc.json        # {Pneumonia: 0.87, Cardiomegaly: 0.91, ...}
        optimal_thresholds.json
        classification_report.json
      model/
        chest_pathology.pth
        pathology_labels.json
        optimal_thresholds.json
    bone_pathology/
      tensorboard_logs/
      plots/
        class_distribution.png    # Баланс normal/abnormal
        body_part_distribution.png # Снимков по частям тела
        training_curves.png       # Loss, AUC, accuracy, LR
        roc_curve.png             # ROC для pathology detection
        confusion_matrix_pathology.png  # normal/abnormal
        confusion_matrix_body_part.png  # 7 частей тела
        per_bodypart_auc.png      # AUC по каждой части тела
        gradcam_examples.png      # 14 примеров Grad-CAM хитмапов
        worst_predictions.png     # 10 ошибок модели
      metrics/
        test_metrics.json         # {pathology_auc, sensitivity, specificity, body_part_accuracy}
        per_bodypart_auc.json     # {elbow: 0.89, finger: 0.85, ...}
        classification_report.json
        optimal_threshold.json
      model/
        bone_pathology.pth
        bone_config.json          # архитектура, body_parts, threshold
```

**Добавить в requirements ноутбуков**: `tensorboard`, `tensorboardX` (для Colab)

**Новый файл `notebooks/utils/tensorboard_utils.py`**:

```python
"""Хелперы для логирования в TensorBoard во всех ноутбуках."""

import os
import json
import numpy as np
import matplotlib.pyplot as plt
from torch.utils.tensorboard import SummaryWriter
from datetime import datetime


def create_writer(experiment_name: str, base_dir: str = "training_artifacts") -> SummaryWriter:
    """Создать TensorBoard writer с уникальным run name."""
    log_dir = os.path.join(base_dir, experiment_name, "tensorboard_logs",
                           datetime.now().strftime("%Y%m%d_%H%M%S"))
    return SummaryWriter(log_dir=log_dir)


def log_training_step(writer: SummaryWriter, epoch: int,
                      train_loss: float, val_loss: float,
                      val_metrics: dict, lr: float):
    """Логировать метрики одной эпохи."""
    writer.add_scalars("Loss", {"train": train_loss, "val": val_loss}, epoch)
    for name, value in val_metrics.items():
        writer.add_scalar(f"Metrics/{name}", value, epoch)
    writer.add_scalar("LearningRate", lr, epoch)


def log_images(writer: SummaryWriter, tag: str, images: np.ndarray, step: int):
    """Логировать batch изображений (N, H, W, C) в TensorBoard."""
    # images: numpy array (N, H, W, 3), значения [0, 255]
    images_tensor = images.transpose(0, 3, 1, 2) / 255.0  # (N, C, H, W)
    import torch
    writer.add_images(tag, torch.from_numpy(images_tensor).float(), step)


def log_confusion_matrix(writer: SummaryWriter, cm: np.ndarray,
                         class_names: list, step: int):
    """Логировать confusion matrix как figure в TensorBoard."""
    fig = plot_confusion_matrix_figure(cm, class_names)
    writer.add_figure("ConfusionMatrix", fig, step)


def log_pr_curve(writer: SummaryWriter, tag: str,
                 y_true: np.ndarray, y_scores: np.ndarray, step: int):
    """Логировать Precision-Recall кривую."""
    import torch
    writer.add_pr_curve(tag, torch.from_numpy(y_true),
                        torch.from_numpy(y_scores), step)


def log_model_graph(writer: SummaryWriter, model, input_tensor):
    """Логировать граф модели."""
    writer.add_graph(model, input_tensor)


def log_hparams(writer: SummaryWriter, hparams: dict, metrics: dict):
    """Логировать гиперпараметры и финальные метрики."""
    writer.add_hparams(hparams, metrics)


def save_plot(fig: plt.Figure, experiment_name: str, filename: str,
              base_dir: str = "training_artifacts", dpi: int = 150):
    """Сохранить matplotlib figure как PNG."""
    plots_dir = os.path.join(base_dir, experiment_name, "plots")
    os.makedirs(plots_dir, exist_ok=True)
    path = os.path.join(plots_dir, filename)
    fig.savefig(path, dpi=dpi, bbox_inches='tight', facecolor='white')
    print(f"Saved: {path}")
    return path


def save_metrics(metrics: dict, experiment_name: str, filename: str,
                 base_dir: str = "training_artifacts"):
    """Сохранить словарь метрик как JSON."""
    metrics_dir = os.path.join(base_dir, experiment_name, "metrics")
    os.makedirs(metrics_dir, exist_ok=True)
    path = os.path.join(metrics_dir, filename)
    with open(path, 'w') as f:
        json.dump(metrics, f, indent=2, ensure_ascii=False)
    print(f"Saved: {path}")
    return path


def save_model(model_state_dict, experiment_name: str, filename: str,
               base_dir: str = "training_artifacts"):
    """Сохранить веса модели."""
    import torch
    model_dir = os.path.join(base_dir, experiment_name, "model")
    os.makedirs(model_dir, exist_ok=True)
    path = os.path.join(model_dir, filename)
    torch.save(model_state_dict, path)
    print(f"Saved: {path}")
    return path


def plot_confusion_matrix_figure(cm, class_names):
    """Создать matplotlib figure с confusion matrix."""
    fig, ax = plt.subplots(figsize=(8, 6))
    im = ax.imshow(cm, interpolation='nearest', cmap=plt.cm.Blues)
    ax.figure.colorbar(im, ax=ax)
    ax.set(xticks=range(len(class_names)), yticks=range(len(class_names)),
           xticklabels=class_names, yticklabels=class_names,
           ylabel='True label', xlabel='Predicted label',
           title='Confusion Matrix')
    plt.setp(ax.get_xticklabels(), rotation=45, ha="right")
    # Числа в ячейках
    thresh = cm.max() / 2.
    for i in range(cm.shape[0]):
        for j in range(cm.shape[1]):
            ax.text(j, i, format(cm[i, j], 'd'),
                    ha="center", va="center",
                    color="white" if cm[i, j] > thresh else "black")
    fig.tight_layout()
    return fig
```

### TensorBoard в каждом ноутбуке — паттерн использования

Каждый ноутбук следует одному и тому же паттерну:

```python
# === Ячейка 1: Установка ===
!pip install torch torchvision tensorboard matplotlib scikit-learn

# === Ячейка 2: TensorBoard setup ===
import sys
sys.path.append('..')  # для import из utils/
from utils.tensorboard_utils import *

EXPERIMENT_NAME = "type_classifier"  # или "chest_pathology", "lung_segmentation"
writer = create_writer(EXPERIMENT_NAME)

# Запуск TensorBoard в Colab (inline):
%load_ext tensorboard
%tensorboard --logdir training_artifacts/{EXPERIMENT_NAME}/tensorboard_logs

# === В training loop ===
for epoch in range(num_epochs):
    train_loss = train_one_epoch(...)
    val_loss, val_metrics = validate(...)

    # TensorBoard логирование
    log_training_step(writer, epoch, train_loss, val_loss,
                      val_metrics, optimizer.param_groups[0]['lr'])

    # Логировать примеры предсказаний каждые 5 эпох
    if epoch % 5 == 0:
        sample_images = get_sample_predictions(model, val_loader)
        log_images(writer, "Predictions", sample_images, epoch)

# === После обучения: логировать гиперпараметры ===
log_hparams(writer, {
    "model": "resnet50",
    "lr": 1e-4,
    "batch_size": 32,
    "epochs": 15,
    "optimizer": "Adam",
    "frozen_epochs": 5,
}, {
    "hparam/accuracy": best_accuracy,
    "hparam/auc": best_auc,
})

# === Evaluation: сохранить графики и метрики ===

# 1. Training curves
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 5))
ax1.plot(train_losses, label='Train'); ax1.plot(val_losses, label='Val')
ax1.set_title('Loss'); ax1.legend()
ax2.plot(val_accuracies); ax2.set_title('Validation Accuracy')
save_plot(fig, EXPERIMENT_NAME, "training_curves.png")

# 2. Confusion matrix
cm = confusion_matrix(y_true, y_pred)
fig = plot_confusion_matrix_figure(cm, ["chest", "bone"])
save_plot(fig, EXPERIMENT_NAME, "confusion_matrix.png")
log_confusion_matrix(writer, cm, ["chest", "bone"], step=num_epochs)

# 3. ROC curve
fig, ax = plt.subplots(figsize=(8, 6))
fpr, tpr, _ = roc_curve(y_true, y_scores)
ax.plot(fpr, tpr, label=f'AUC = {auc_score:.4f}')
ax.plot([0, 1], [0, 1], 'k--'); ax.legend()
ax.set_title('ROC Curve'); ax.set_xlabel('FPR'); ax.set_ylabel('TPR')
save_plot(fig, EXPERIMENT_NAME, "roc_curve.png")

# 4. Финальные метрики в JSON
save_metrics({
    "accuracy": float(accuracy),
    "auc_roc": float(auc_score),
    "f1_score": float(f1),
    "precision": float(precision),
    "recall": float(recall),
}, EXPERIMENT_NAME, "test_metrics.json")

# 5. Сохранить модель
save_model(model.state_dict(), EXPERIMENT_NAME, "type_classifier.pth")

# 6. Закрыть writer
writer.close()
```

### Что логируется в TensorBoard по каждой модели

**Модель 1 (type_classifier)**:
- `Loss/train`, `Loss/val` — скаляры по эпохам
- `Metrics/accuracy`, `Metrics/auc` — скаляры по эпохам
- `LearningRate` — скаляр
- `Predictions` — images каждые 5 эпох (снимки с predicted/true label)
- `ConfusionMatrix` — figure после обучения
- `hparams` — таблица гиперпараметров с финальными метриками
- Граф модели (`add_graph`)

**Модель 2 (chest_pathology)**:
- `Loss/train`, `Loss/val` — скаляры
- `Metrics/mean_auc` — скаляр
- `Metrics/AUC_Pneumonia`, `Metrics/AUC_Cardiomegaly`, ... — 14 per-class AUC скаляров
- `LearningRate` — скаляр
- `GradCAM` — images каждые 5 эпох (хитмапы для случайных снимков)
- `PR_Curves/Pneumonia`, `PR_Curves/Cardiomegaly`, ... — 14 PR-кривых
- `hparams` — гиперпараметры

**Модель 3 (bone_pathology)**:
- `Loss/train`, `Loss/val` (total, pathology, body_part) — скаляры
- `Metrics/pathology_auc`, `Metrics/body_part_accuracy` — скаляры
- `LearningRate` — скаляр
- `GradCAM` — images каждые 5 эпох (снимки костей с хитмапом патологий)
- `ConfusionMatrix` — figures (pathology + body part) после обучения
- `hparams` — гиперпараметры

### Просмотр TensorBoard

**В Google Colab** (inline):
```python
%load_ext tensorboard
%tensorboard --logdir training_artifacts/
```

**Локально** (после скачивания артефактов):
```bash
pip install tensorboard
tensorboard --logdir notebooks/training_artifacts/ --port 6006
# Открыть http://localhost:6006
```

**В docker-compose** (опционально, для демо на защите):
Можно добавить TensorBoard как 5-й сервис для просмотра логов обучения:
```yaml
  tensorboard:
    image: tensorflow/tensorflow:latest
    command: tensorboard --logdir /logs --host 0.0.0.0 --port 6006
    ports:
      - "6006:6006"
    volumes:
      - ./notebooks/training_artifacts:/logs:ro
```

### 1.1 Ноутбук `01_type_classifier.ipynb`

**Цель**: классифицировать рентген как "chest" или "bone"

| Параметр | Значение |
|---|---|
| Архитектура | `torchvision.models.resnet50(weights=ResNet50_Weights.IMAGENET1K_V2)` → заменить `model.fc = nn.Linear(2048, 2)` |
| Датасеты | ChestX-ray14 (NIH, ~50k снимков) + MURA (Stanford, ~37k) |
| Вход | 224×224 RGB |
| Выход | Softmax [chest, bone] |
| Split | 80/10/10 train/val/test |
| Loss | CrossEntropyLoss |
| Optimizer | Adam, lr=1e-4 |
| Scheduler | ReduceLROnPlateau(patience=3, factor=0.1) |
| Batch size | 32 |
| Эпохи | 5 (frozen backbone) + 10 (unfrozen) = 15 |
| Augmentation | RandomHorizontalFlip, RandomRotation(10), ColorJitter(brightness=0.2), RandomResizedCrop(224) |
| Целевые метрики | Accuracy > 98%, AUC-ROC > 0.99 |

**Структура ноутбука (ячейки)**:

1. **Установка и импорты** — `pip install torch torchvision matplotlib scikit-learn tensorboard`, mount Google Drive
2. **TensorBoard setup** — `create_writer("type_classifier")`, `%load_ext tensorboard`, inline запуск `%tensorboard --logdir training_artifacts/type_classifier/tensorboard_logs`
3. **Загрузка данных** — скачать ChestX-ray14 через Kaggle API, MURA через Stanford. Распаковать.
4. **Создание датасета** — `CustomDataset(Dataset)` с `__getitem__` и `__len__`. Labels: `{0: "chest", 1: "bone"}`. Трансформации через `torchvision.transforms.Compose`.
5. **DataLoaders** — `train_loader`, `val_loader`, `test_loader` с `num_workers=2`, `pin_memory=True`
6. **Модель + log graph** — ResNet50, freeze backbone, `log_model_graph(writer, model, sample_input)`
7. **Training loop + TensorBoard** — Phase 1 (5 frozen) + Phase 2 (10 unfrozen). Каждую эпоху: `log_training_step(writer, epoch, train_loss, val_loss, {"accuracy": val_acc, "auc": val_auc}, lr)`. Каждые 5 эпох: `log_images(writer, "Predictions", sample_predictions, epoch)`. Best model checkpoint.
8. **Log hparams** — `log_hparams(writer, {model, lr, batch_size, epochs, optimizer}, {accuracy, auc})`
9. **Evaluation + save plots** — confusion_matrix → `save_plot(fig, "type_classifier", "confusion_matrix.png")` + `log_confusion_matrix(writer)`. ROC-кривая → `save_plot(fig, "type_classifier", "roc_curve.png")`. Training curves → `save_plot(fig, "type_classifier", "training_curves.png")`
10. **Примеры ошибок** — 10 misclassified снимков → `save_plot(fig, "type_classifier", "misclassified_examples.png")`
11. **Save metrics** — `save_metrics({accuracy, auc, f1, precision, recall}, "type_classifier", "test_metrics.json")`
12. **Экспорт модели** — `save_model(model.state_dict(), "type_classifier", "type_classifier.pth")` + JSON class mapping. `writer.close()`

### 1.2 Ноутбук `02_chest_pathology_detector.ipynb`

**Цель**: multi-label классификация 14 патологий грудной клетки

| Параметр | Значение |
|---|---|
| Архитектура | `torchvision.models.densenet121(weights=DenseNet121_Weights.IMAGENET1K_V1)` → `model.classifier = nn.Linear(1024, 14)` |
| Датасет | ChestX-ray14 (NIH) — 112,120 снимков, 14 multi-label классов |
| Вход | 512×512 RGB (изменено с 224 в процессе обучения) |
| Выход | 14 sigmoid-значений (одновременно несколько патологий) |
| Split | Официальный: `train_val_list.txt` / `test_list.txt` |
| Loss | BCEWithLogitsLoss(pos_weight=computed_weights) |
| Optimizer | Adam, lr=1e-4, weight_decay=1e-5 |
| Scheduler | ReduceLROnPlateau(patience=3, factor=0.1, monitor='val_auc') |
| Batch size | 32 |
| Эпохи | 20 |
| Целевые метрики | Mean AUC-ROC > 0.80 |

**14 патологий** (с русскими названиями для UI):
```python
# Реальные 14 классов (CheXpert dataset, отличаются от первоначального плана ChestX-ray14)
PATHOLOGIES = {
    "Atelectasis":                "Ателектаз",
    "Cardiomegaly":               "Кардиомегалия",
    "Consolidation":              "Консолидация",
    "Edema":                      "Отёк лёгких",
    "Enlarged Cardiomediastinum":  "Расширение средостения",
    "Fracture":                   "Перелом",
    "Lung Lesion":                "Образование в лёгком",
    "Lung Opacity":               "Затемнение в лёгком",
    "No Finding":                 "Норма",
    "Pleural Effusion":           "Плевральный выпот",
    "Pleural Other":              "Другая патология плевры",
    "Pneumonia":                  "Пневмония",
    "Pneumothorax":               "Пневмоторакс",
    "Support Devices":            "Медицинские устройства",
}
```

**Структура ноутбука**:

1. **Установка** — `pip install torch torchvision matplotlib scikit-learn tensorboard`, Kaggle API
2. **TensorBoard setup** — `create_writer("chest_pathology")`, inline `%tensorboard`
3. **EDA** — парсинг `Data_Entry_2017.csv`, гистограмма классов → `save_plot(fig, "chest_pathology", "class_distribution.png")`, co-occurrence matrix → `save_plot(fig, "chest_pathology", "cooccurrence_matrix.png")`
4. **Подсчёт pos_weight** — `neg_count / pos_count` для каждого класса → `BCEWithLogitsLoss`
5. **Custom Dataset** — multi-label: `"Pneumonia|Effusion"` → multi-hot `[0,0,1,0,...,1,0]`
6. **Модель + log graph** — DenseNet121, `log_model_graph(writer, model, sample_input)`
7. **Training loop + TensorBoard** — 20 эпох. Каждую эпоху: `log_training_step(writer, epoch, train_loss, val_loss, {"mean_auc": val_auc}, lr)` + 14 per-class AUC: `writer.add_scalar(f"AUC/{pathology}", auc_val, epoch)`. Каждые 5 эпох: Grad-CAM heatmaps → `log_images(writer, "GradCAM", heatmap_grid, epoch)`
8. **Log hparams** — `log_hparams(writer, {model, lr, batch_size, pos_weight_strategy}, {mean_auc})`
9. **Evaluation + save plots** — per-class AUC bars → `save_plot(fig, "chest_pathology", "per_class_auc.png")`. 14 ROC-кривых → `save_plot(fig, "chest_pathology", "roc_curves_all_classes.png")`. PR-кривые → `save_plot(fig, "chest_pathology", "precision_recall_curves.png")` + `log_pr_curve(writer)` для каждого класса
10. **Optimal thresholds** — Youden's J → `save_metrics(thresholds, "chest_pathology", "optimal_thresholds.json")`
11. **Grad-CAM визуализация** — 10 примеров side-by-side → `save_plot(fig, "chest_pathology", "gradcam_examples.png")`
12. **Save metrics** — `save_metrics(per_class_auc, "chest_pathology", "per_class_auc.json")`
13. **Экспорт модели** — `save_model(state_dict, "chest_pathology", "chest_pathology.pth")` + labels JSON. `writer.close()`

### 1.3 Ноутбук `03_bone_pathology.ipynb`

**Цель**: Multi-task классификация патологий костей (часть тела + normal/abnormal) + Grad-CAM хитмап

| Параметр | Значение |
|---|---|
| Архитектура | Multi-task DenseNet169: общий backbone → два head'а |
| Датасеты | MURA v1.1 (~40K снимков, 7 частей тела) + FracAtlas (~4K, переломы) = ~44K |
| Вход | 512×512 RGB (изменено с 320 в процессе обучения) |
| Выход 1 | 7 классов (softmax) — часть тела (elbow, finger, forearm, hand, humerus, shoulder, wrist) |
| Выход 2 | 1 (sigmoid) — normal/abnormal |
| Split | MURA official train/valid; valid делится 50/50 на val/test (patient-level) |
| Loss | `0.3 × CrossEntropy(body_part) + 0.7 × BCE(pathology)` с pos_weight |
| Optimizer | AdamW, weight_decay=1e-4 |
| Phase 1 | 5 эпох, frozen backbone, lr=1e-3 (только heads) |
| Phase 2 | 15 эпох, unfrozen, differential LR: backbone=1e-5, heads=1e-4 |
| Scheduler | ReduceLROnPlateau(patience=3, factor=0.1, monitor='val_auc') |
| Early stopping | patience=7 |
| Batch size | 32 |
| Augmentation | albumentations: RandomResizedCrop(320), HorizontalFlip, Rotate(15), CLAHE, RandomBrightnessContrast, GaussNoise |
| Mixed precision | torch.amp.autocast('cuda') + GradScaler('cuda') |
| Целевые метрики | Pathology AUC > 0.85, Sensitivity > 0.80, Body part accuracy > 0.90 |

**7 частей тела** (с русскими названиями для UI):
```python
BODY_PARTS = {
    "elbow":    "Локоть",
    "finger":   "Палец",
    "forearm":  "Предплечье",
    "hand":     "Кисть",
    "humerus":  "Плечевая кость",
    "shoulder": "Плечо",
    "wrist":    "Запястье",
}
```

**Архитектура модели:**
```python
class BonePathologyModel(nn.Module):
    def __init__(self, num_body_parts=7):
        super().__init__()
        backbone = models.densenet169(weights=DenseNet169_Weights.IMAGENET1K_V1)
        self.features = backbone.features       # общий feature extractor
        self.pool = nn.AdaptiveAvgPool2d(1)
        num_features = 1664                     # DenseNet169 output channels

        # Head 1: часть тела (7 классов)
        self.body_part_head = nn.Sequential(
            nn.Dropout(0.3), nn.Linear(num_features, num_body_parts))

        # Head 2: патология (бинарно)
        self.pathology_head = nn.Sequential(
            nn.Dropout(0.3), nn.Linear(num_features, 1))

    def forward(self, x):
        features = F.relu(self.features(x))
        pooled = self.pool(features).flatten(1)
        return self.body_part_head(pooled), self.pathology_head(pooled)
```

**Grad-CAM**: цепляется к `model.features.denseblock4`, генерирует хитмап от pathology_head — показывает где модель обнаружила аномалию.

**Структура ноутбука**:

1. **Установка** — `pip install albumentations tensorboard seaborn opencv-python-headless`
2. **TensorBoard setup** — writer + inline `%tensorboard`
3. **Парсинг MURA** — обход дерева папок, извлечение: image_path, body_part, label, patient_id. Label из имени study: `study1_positive` → abnormal
4. **Парсинг FracAtlas** — все снимки → abnormal
5. **EDA** — гистограмма по частям тела, баланс normal/abnormal, примеры снимков → `save_plot("class_distribution.png")`, `save_plot("body_part_distribution.png")`
6. **Patient-level split** — train (MURA train + FracAtlas) / val / test. Проверка: нет утечки пациентов
7. **pos_weight** для BCE (n_normal / n_abnormal)
8. **Augmentation** — albumentations (НЕ использовать VerticalFlip — анатомически некорректно)
9. **Dataset** — возвращает `(image, body_part_label, pathology_label)`
10. **DataLoaders** + проверка shapes
11. **Модель** — BonePathologyModel + log_model_graph
12. **Loss** — комбинированный: 0.3*CE(body_part) + 0.7*BCE(pathology)
13. **Training loop** — Phase 1 (frozen, 5 ep) → Phase 2 (unfrozen, differential LR, 15 ep). TensorBoard: loss, AUC, accuracy, LR. Каждые 5 эпох: Grad-CAM примеры
14. **Log hparams**
15. **Training curves** — loss, AUC, body_part_accuracy, LR
16. **Загрузка лучшей модели + тест** — pathology: AUC, confusion matrix, classification report. Body part: confusion matrix, per-class accuracy
17. **Per-body-part pathology AUC** — AUC отдельно для каждой части тела (bar chart)
18. **ROC curve** — pathology detection
19. **Confusion matrices** — 2 штуки: pathology (normal/abnormal) + body part (7 классов)
20. **Grad-CAM визуализация** — 14 примеров (по 2 на часть тела: normal + abnormal) → `save_plot("gradcam_examples.png")`
21. **Optimal threshold** — Youden's J для pathology → `save_metrics("optimal_threshold.json")`
22. **Worst predictions** — 10 ошибок модели
23. **Save metrics** — `test_metrics.json`, `per_bodypart_auc.json`, `classification_report.json`
24. **Экспорт модели** — `bone_pathology.pth` + `bone_config.json` (архитектура, body_parts, threshold, метрики). `writer.close()`

### 1.4 Утилиты для ноутбуков `notebooks/utils/`

**`dataset_utils.py`**:
```python
def download_chest_xray14(target_dir: str) -> None: ...
def download_mura(target_dir: str) -> None: ...
def download_montgomery(target_dir: str) -> None: ...
def download_jsrt(target_dir: str) -> None: ...
def create_train_val_test_split(data, ratios=(0.8, 0.1, 0.1), seed=42): ...
```

**`visualization.py`**:
```python
def plot_training_curves(train_losses, val_losses, val_metrics, metric_name): ...
def plot_confusion_matrix(y_true, y_pred, class_names): ...
def plot_roc_curves(y_true, y_scores, class_names): ...
def plot_segmentation_comparison(images, gt_masks, pred_masks, n=5): ...
def plot_gradcam_grid(images, heatmaps, labels, n=10): ...
```

**`metrics.py`**:
```python
def compute_auc_roc(y_true, y_scores, class_names) -> dict: ...
def compute_dice(pred_mask, gt_mask) -> float: ...
def compute_iou(pred_mask, gt_mask) -> float: ...
def find_optimal_thresholds(y_true, y_scores) -> list[float]: ...
```

---

## ФАЗА 2: ML-сервис (Python FastAPI) — ⬜ В РАБОТЕ → ветка `feature/ml-service`

Создать папку `ml-service/` в корне проекта.

### 2.1 `ml-service/requirements.txt`

```
fastapi==0.115.0
uvicorn[standard]==0.30.0
python-multipart==0.0.9
torch==2.1.2
torchvision==0.16.2
Pillow==10.4.0
numpy==1.26.4
opencv-python-headless==4.10.0.84
pydantic==2.9.0
pydantic-settings==2.5.0
```

### 2.2 `ml-service/app/config.py`

```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    model_dir: str = "./model_weights"
    device: str = "cpu"                    # "cpu" или "cuda"
    type_classifier_path: str = "type_classifier.pth"
    chest_pathology_path: str = "chest_pathology.pth"
    bone_pathology_path: str = "bone_pathology.pth"
    pathology_threshold: float = 0.5       # дефолтный порог для chest
    log_level: str = "info"

    class Config:
        env_prefix = "ML_"
```

### 2.3 `ml-service/app/main.py`

```python
from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.config import Settings
from app.services.pipeline import AnalysisPipeline
from app.models.type_classifier import TypeClassifier
from app.models.chest_pathology import ChestPathologyDetector
from app.models.bone_pathology import BonePathologyDetector
from app.routers import analysis, health

pipeline: AnalysisPipeline | None = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Загрузка моделей при старте, освобождение при остановке."""
    global pipeline
    settings = Settings()

    type_clf = TypeClassifier(settings)
    chest_det = ChestPathologyDetector(settings)
    bone_det = BonePathologyDetector(settings)

    pipeline = AnalysisPipeline(type_clf, chest_det, bone_det)
    yield
    del pipeline

app = FastAPI(title="Medical AI ML Service", version="1.0.0", lifespan=lifespan)
app.include_router(health.router, tags=["health"])
app.include_router(analysis.router, prefix="/analyze", tags=["analysis"])
```

### 2.4 `ml-service/app/models/type_classifier.py`

```python
import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image

class TypeClassifier:
    CLASS_NAMES = ["chest", "bone"]

    def __init__(self, settings):
        self.device = torch.device(settings.device)
        self.model = models.resnet50(weights=None)
        self.model.fc = nn.Linear(2048, 2)
        state_dict = torch.load(
            f"{settings.model_dir}/{settings.type_classifier_path}",
            map_location=self.device
        )
        self.model.load_state_dict(state_dict)
        self.model.to(self.device)
        self.model.eval()

        self.transform = transforms.Compose([
            transforms.Resize(256),
            transforms.CenterCrop(224),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
        ])

    def predict(self, image: Image.Image) -> tuple[str, float]:
        tensor = self.transform(image).unsqueeze(0).to(self.device)
        with torch.no_grad():
            output = self.model(tensor)
            probs = torch.softmax(output, dim=1)[0]
        idx = probs.argmax().item()
        return self.CLASS_NAMES[idx], probs[idx].item()
```

### 2.5 `ml-service/app/models/chest_pathology.py`

```python
import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image
from app.utils.gradcam import GradCAM

class ChestPathologyDetector:
    # Реальные 14 классов (CheXpert, НЕ ChestX-ray14 из первоначального плана)
    PATHOLOGIES = [
        ("Atelectasis", "Ателектаз"),
        ("Cardiomegaly", "Кардиомегалия"),
        ("Consolidation", "Консолидация"),
        ("Edema", "Отёк лёгких"),
        ("Enlarged Cardiomediastinum", "Расширение средостения"),
        ("Fracture", "Перелом"),
        ("Lung Lesion", "Образование в лёгком"),
        ("Lung Opacity", "Затемнение в лёгком"),
        ("No Finding", "Норма"),
        ("Pleural Effusion", "Плевральный выпот"),
        ("Pleural Other", "Другая патология плевры"),
        ("Pneumonia", "Пневмония"),
        ("Pneumothorax", "Пневмоторакс"),
        ("Support Devices", "Медицинские устройства"),
    ]

    def __init__(self, settings):
        self.device = torch.device(settings.device)
        self.threshold = settings.pathology_threshold
        self.model = models.densenet121(weights=None)
        self.model.classifier = nn.Linear(1024, 14)
        state_dict = torch.load(
            f"{settings.model_dir}/{settings.pathology_detector_path}",
            map_location=self.device
        )
        self.model.load_state_dict(state_dict)
        self.model.to(self.device)
        self.model.eval()

        # Grad-CAM на последний conv layer DenseNet121
        self.gradcam = GradCAM(self.model, target_layer=self.model.features.denseblock4)

        self.transform = transforms.Compose([
            transforms.Resize(256),
            transforms.CenterCrop(224),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
        ])

    def predict(self, image: Image.Image) -> list[dict]:
        tensor = self.transform(image).unsqueeze(0).to(self.device)
        with torch.no_grad():
            output = self.model(tensor)
            probs = torch.sigmoid(output)[0]

        results = []
        for i, (en_name, ru_name) in enumerate(self.PATHOLOGIES):
            conf = probs[i].item()
            results.append({
                "label": en_name,
                "labelRu": ru_name,
                "confidence": round(conf, 4),
            })
        return results

    def generate_gradcam(self, image: Image.Image, class_idx: int) -> np.ndarray:
        """Возвращает heatmap numpy array (H, W) в диапазоне [0, 1]."""
        tensor = self.transform(image).unsqueeze(0).to(self.device)
        return self.gradcam(tensor, class_idx)
```

### 2.6 `ml-service/app/models/bone_pathology.py`

```python
import json
import torch
import torch.nn as nn
import torch.nn.functional as F
import numpy as np
from torchvision import models, transforms
from PIL import Image
from app.utils.gradcam import GradCAM

class BonePathologyModel(nn.Module):
    """Multi-task DenseNet169: body part (7 cls) + pathology (binary)."""
    def __init__(self, num_body_parts=7):
        super().__init__()
        backbone = models.densenet169(weights=None)
        self.features = backbone.features
        self.pool = nn.AdaptiveAvgPool2d(1)
        num_features = 1664
        self.body_part_head = nn.Sequential(nn.Dropout(0.3), nn.Linear(num_features, num_body_parts))
        self.pathology_head = nn.Sequential(nn.Dropout(0.3), nn.Linear(num_features, 1))

    def forward(self, x):
        features = F.relu(self.features(x))
        pooled = self.pool(features).flatten(1)
        return self.body_part_head(pooled), self.pathology_head(pooled)


class BonePathologyDetector:
    BODY_PARTS = [
        ("elbow", "Локоть"), ("finger", "Палец"), ("forearm", "Предплечье"),
        ("hand", "Кисть"), ("humerus", "Плечевая кость"),
        ("shoulder", "Плечо"), ("wrist", "Запястье"),
    ]

    def __init__(self, settings):
        self.device = torch.device(settings.device)

        # Загрузить конфиг модели
        config_path = f"{settings.model_dir}/bone_config.json"
        with open(config_path) as f:
            self.config = json.load(f)
        self.threshold = self.config.get("pathology_threshold", 0.5)

        self.model = BonePathologyModel(num_body_parts=7)
        state_dict = torch.load(
            f"{settings.model_dir}/{settings.bone_pathology_path}",
            map_location=self.device
        )
        self.model.load_state_dict(state_dict)
        self.model.to(self.device)
        self.model.eval()

        # Grad-CAM на последний dense block
        self.gradcam = GradCAM(self.model, target_layer=self.model.features.denseblock4)

        self.transform = transforms.Compose([
            transforms.Resize((320, 320)),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
        ])

    def predict(self, image: Image.Image) -> dict:
        tensor = self.transform(image).unsqueeze(0).to(self.device)
        with torch.no_grad():
            body_part_out, pathology_out = self.model(tensor)
            body_part_probs = torch.softmax(body_part_out, dim=1)[0]
            pathology_prob = torch.sigmoid(pathology_out)[0, 0].item()

        bp_idx = body_part_probs.argmax().item()
        bp_en, bp_ru = self.BODY_PARTS[bp_idx]

        return {
            "body_part": bp_en,
            "body_part_ru": bp_ru,
            "body_part_confidence": round(body_part_probs[bp_idx].item(), 4),
            "pathology_confidence": round(pathology_prob, 4),
            "is_abnormal": pathology_prob > self.threshold,
        }

    def generate_gradcam(self, image: Image.Image) -> np.ndarray:
        """Grad-CAM от pathology head. Возвращает heatmap (H, W) [0, 1]."""
        tensor = self.transform(image).unsqueeze(0).to(self.device)
        self.model.eval()
        body_part_out, pathology_out = self.model(tensor)
        self.model.zero_grad()
        pathology_out[0, 0].backward()
        return self.gradcam.compute()
```

### 2.7 `ml-service/app/utils/gradcam.py`

```python
import torch
import torch.nn.functional as F
import numpy as np

class GradCAM:
    """Grad-CAM: Visual Explanations from Deep Networks (Selvaraju et al. 2017)."""

    def __init__(self, model, target_layer):
        self.model = model
        self.gradients = None
        self.activations = None

        # Регистрируем хуки на target layer
        target_layer.register_forward_hook(self._save_activation)
        target_layer.register_full_backward_hook(self._save_gradient)

    def _save_activation(self, module, input, output):
        self.activations = output.detach()

    def _save_gradient(self, module, grad_input, grad_output):
        self.gradients = grad_output[0].detach()

    def __call__(self, input_tensor: torch.Tensor, class_idx: int) -> np.ndarray:
        """
        Генерирует Grad-CAM heatmap.
        Returns: numpy array (H, W) в диапазоне [0, 1].
        """
        self.model.eval()
        output = self.model(input_tensor)

        self.model.zero_grad()
        target = output[0, class_idx]
        target.backward()

        # Глобальное усреднение градиентов → веса для каждого канала
        weights = self.gradients.mean(dim=[2, 3], keepdim=True)  # (1, C, 1, 1)

        # Взвешенная сумма activation maps
        cam = (weights * self.activations).sum(dim=1, keepdim=True)  # (1, 1, H, W)
        cam = F.relu(cam)  # Только положительное влияние

        # Нормализация в [0, 1]
        cam = cam.squeeze()
        cam = cam - cam.min()
        if cam.max() > 0:
            cam = cam / cam.max()

        # Ресайз до размера входного изображения
        cam = F.interpolate(
            cam.unsqueeze(0).unsqueeze(0),
            size=input_tensor.shape[2:],
            mode='bilinear',
            align_corners=False
        ).squeeze().cpu().numpy()

        return cam
```

### 2.8 `ml-service/app/services/pipeline.py`

```python
import time
import io
import base64
import numpy as np
import cv2
from PIL import Image
from app.models.type_classifier import TypeClassifier
from app.models.chest_pathology import ChestPathologyDetector
from app.models.bone_pathology import BonePathologyDetector

class AnalysisPipeline:
    def __init__(self, type_clf: TypeClassifier, chest_det: ChestPathologyDetector, bone_det: BonePathologyDetector):
        self.type_classifier = type_clf
        self.chest_detector = chest_det
        self.bone_detector = bone_det

    def analyze(self, image_bytes: bytes, image_id: str) -> dict:
        start = time.time()

        # 1. Загрузить и подготовить изображение
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")

        # 2. Классификация типа снимка
        image_type, type_conf = self.type_classifier.predict(image)

        result = {
            "image_id": image_id,
            "image_type": image_type,
            "type_confidence": round(type_conf, 4),
            "classifications": [],
            "overall_classification": "normal",
            "heatmap_base64": None,
            "bone_result": None,
            "findings": [],
            "processing_time_ms": 0,
            "model_versions": {
                "type_classifier": "v1.0",
                "chest_pathology": "v1.0",
                "bone_pathology": "v1.0",
            },
        }

        if image_type == "chest":
            # 3. Детекция патологий лёгких (14 классов)
            classifications = self.chest_detector.predict(image)
            result["classifications"] = classifications

            # 4. Определить overall classification
            positive = [c for c in classifications if c["confidence"] > self.chest_detector.threshold]
            result["overall_classification"] = "pathology" if positive else "normal"

            # 5. Grad-CAM для топ-патологии
            if positive:
                top = max(positive, key=lambda c: c["confidence"])
                top_idx = next(
                    i for i, (en, _) in enumerate(self.chest_detector.PATHOLOGIES)
                    if en == top["label"]
                )
                heatmap = self.chest_detector.generate_gradcam(image, top_idx)
                heatmap_overlay = self._create_heatmap_overlay(image, heatmap)
                result["heatmap_base64"] = self._numpy_to_base64(heatmap_overlay)

                # 6. Генерация findings
                result["findings"] = self._generate_findings(positive)

        elif image_type == "bone":
            # 3. Детекция патологий костей (body part + normal/abnormal)
            bone_result = self.bone_detector.predict(image)
            result["bone_result"] = bone_result
            result["overall_classification"] = "pathology" if bone_result["is_abnormal"] else "normal"

            # 4. Grad-CAM если обнаружена патология
            if bone_result["is_abnormal"]:
                heatmap = self.bone_detector.generate_gradcam(image)
                heatmap_overlay = self._create_heatmap_overlay(image, heatmap)
                result["heatmap_base64"] = self._numpy_to_base64(heatmap_overlay)

                result["findings"] = [{
                    "type": "bone_abnormality",
                    "typeRu": "Аномалия кости",
                    "confidence": bone_result["pathology_confidence"],
                    "severity": "high" if bone_result["pathology_confidence"] > 0.8 else "medium",
                    "description": f"Обнаружена патология: {bone_result['body_part_ru']} "
                                   f"(уверенность {bone_result['pathology_confidence']:.1%})",
                }]

        result["processing_time_ms"] = int((time.time() - start) * 1000)
        return result

    def _create_heatmap_overlay(self, image: Image.Image, heatmap: np.ndarray) -> np.ndarray:
        """Наложить jet-colormap heatmap на изображение с alpha=0.4."""
        size = heatmap.shape[:2][::-1]  # (W, H)
        img_array = np.array(image.resize(size))
        heatmap_uint8 = (heatmap * 255).astype(np.uint8)
        heatmap_color = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)
        heatmap_color = cv2.cvtColor(heatmap_color, cv2.COLOR_BGR2RGB)
        overlay = (img_array * 0.6 + heatmap_color * 0.4).astype(np.uint8)
        return overlay

    def _generate_findings(self, positive_classifications: list[dict]) -> list[dict]:
        """Генерация описательных findings для обнаруженных патологий лёгких."""
        severity_map = {
            "Pneumonia": "high", "Pneumothorax": "high", "Mass": "high",
            "Edema": "high", "Consolidation": "medium", "Effusion": "medium",
            "Infiltration": "medium", "Cardiomegaly": "medium",
            "Atelectasis": "low", "Emphysema": "low", "Fibrosis": "low",
            "Nodule": "medium", "Pleural_Thickening": "low", "Hernia": "low",
        }
        findings = []
        for cls in positive_classifications:
            findings.append({
                "type": cls["label"],
                "typeRu": cls["labelRu"],
                "confidence": cls["confidence"],
                "severity": severity_map.get(cls["label"], "low"),
                "description": f"Обнаружены признаки: {cls['labelRu']} "
                               f"(уверенность {cls['confidence']:.1%})",
            })
        return sorted(findings, key=lambda f: f["confidence"], reverse=True)

    @staticmethod
    def _numpy_to_base64(img_array: np.ndarray) -> str:
        img = Image.fromarray(img_array)
        buffer = io.BytesIO()
        img.save(buffer, format="PNG")
        return base64.b64encode(buffer.getvalue()).decode("utf-8")
```

### 2.9 `ml-service/app/routers/analysis.py`

```python
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from app.main import pipeline

router = APIRouter()

@router.post("")
async def analyze_image(
    image: UploadFile = File(...),
    image_id: str = Form(...),
):
    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(400, "File must be an image")

    image_bytes = await image.read()
    if len(image_bytes) == 0:
        raise HTTPException(400, "Empty file")

    result = pipeline.analyze(image_bytes, image_id)
    return result
```

### 2.10 `ml-service/app/routers/health.py`

```python
from fastapi import APIRouter
from app.main import pipeline

router = APIRouter()

@router.get("/health")
async def health():
    return {
        "status": "ok",
        "models_loaded": pipeline is not None,
    }
```

### 2.11 `ml-service/Dockerfile`

```dockerfile
FROM python:3.11-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 libsm6 libxext6 libxrender-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app/ ./app/

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

---

## ФАЗА 3: Расширение Go-бэкенда (2–3 дня) — ⬜ НЕ НАЧАТО → ветка `feature/analysis-backend`

### 3.1 Новый файл: `backend/internal/domain/analysis.go`

Следуем паттернам проекта: JSON camelCase, pointer для optional с omitempty, binding:"required" для request structs.

```go
package domain

import "time"

// === Entities ===

type AnalysisResult struct {
    ID                    string     `json:"id"`
    ImageID               string     `json:"imageId"`
    PatientID             string     `json:"patientId"`
    ImageType             string     `json:"imageType"`
    TypeConfidence        float64    `json:"typeConfidence"`
    OverallClassification string     `json:"overallClassification"`
    HeatmapPath           *string    `json:"heatmapUrl,omitempty"`
    ProcessingTimeMs      int        `json:"processingTime"`
    Status                string     `json:"status"`
    ErrorMessage          *string    `json:"errorMessage,omitempty"`
    CreatedAt             time.Time  `json:"createdAt"`
    UpdatedAt             time.Time  `json:"updatedAt"`
}

type AnalysisFinding struct {
    ID          string  `json:"id"`
    AnalysisID  string  `json:"analysisId"`
    Type        string  `json:"type"`
    TypeRu      string  `json:"typeRu"`
    Location    string  `json:"location"`
    Severity    string  `json:"severity"`
    Confidence  float64 `json:"confidence"`
    Description string  `json:"description"`
}

type AnalysisClassification struct {
    ID         string  `json:"id"`
    AnalysisID string  `json:"analysisId"`
    Label      string  `json:"label"`
    LabelRu    string  `json:"labelRu"`
    Confidence float64 `json:"confidence"`
}

// === Request/Response ===

type AnalyzeRequest struct {
    ImageID   string `json:"imageId" binding:"required"`
    PatientID string `json:"patientId" binding:"required"`
}

type AnalysisResponse struct {
    Result          AnalysisResult           `json:"result"`
    Findings        []AnalysisFinding        `json:"findings"`
    Classifications []AnalysisClassification `json:"classifications"`
}

type DashboardStats struct {
    TotalPatients     int     `json:"totalPatients"`
    TotalAnalyses     int     `json:"totalAnalyses"`
    NormalCount       int     `json:"normalCount"`
    PathologyCount    int     `json:"pathologyCount"`
    AvgProcessingTime float64 `json:"avgProcessingTime"`
    TodayAnalyses     int     `json:"todayAnalyses"`
}
```

### 3.2 Дополнить `backend/internal/domain/repository.go`

Добавить интерфейсы (следуя паттерну существующих: `Create`, `GetByID`, `GetAll`, etc.):

```go
type AnalysisResultRepository interface {
    Create(result *AnalysisResult) error
    GetByID(id string) (*AnalysisResult, error)
    GetByImageID(imageID string) (*AnalysisResult, error)
    GetByPatientID(patientID string) ([]AnalysisResult, error)
    GetAll() ([]AnalysisResult, error)
    Update(result *AnalysisResult) error
}

type AnalysisFindingRepository interface {
    CreateBatch(findings []AnalysisFinding) error
    GetByAnalysisID(analysisID string) ([]AnalysisFinding, error)
}

type AnalysisClassificationRepository interface {
    CreateBatch(classifications []AnalysisClassification) error
    GetByAnalysisID(analysisID string) ([]AnalysisClassification, error)
}
```

### 3.3 Дополнить `backend/internal/domain/usecase.go`

```go
type AnalysisUseCase interface {
    StartAnalysis(req AnalyzeRequest) (*AnalysisResponse, error)
    GetResult(id string) (*AnalysisResponse, error)
    GetByImageID(imageID string) (*AnalysisResponse, error)
    GetByPatientID(patientID string) ([]AnalysisResult, error)
    GetAll() ([]AnalysisResult, error)
    GetDashboardStats() (*DashboardStats, error)
}
```

### 3.4 Дополнить миграцию `backend/pkg/database/migrations/init.sql`

Добавить в конец файла:

```sql
-- Analysis results
CREATE TABLE IF NOT EXISTS analysis_results (
    id                     TEXT PRIMARY KEY,
    image_id               TEXT NOT NULL REFERENCES medical_images(id) ON DELETE CASCADE,
    patient_id             TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    image_type             TEXT NOT NULL DEFAULT 'chest',
    type_confidence        REAL NOT NULL DEFAULT 0,
    overall_classification TEXT NOT NULL DEFAULT 'normal',
    heatmap_path           TEXT,
    processing_time_ms     INTEGER NOT NULL DEFAULT 0,
    status                 TEXT NOT NULL DEFAULT 'pending',
    error_message          TEXT,
    created_at             TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_analysis_results_image_id ON analysis_results(image_id);
CREATE INDEX IF NOT EXISTS idx_analysis_results_patient_id ON analysis_results(patient_id);

-- Analysis findings
CREATE TABLE IF NOT EXISTS analysis_findings (
    id            TEXT PRIMARY KEY,
    analysis_id   TEXT NOT NULL REFERENCES analysis_results(id) ON DELETE CASCADE,
    type          TEXT NOT NULL,
    type_ru       TEXT NOT NULL DEFAULT '',
    location      TEXT NOT NULL DEFAULT '',
    severity      TEXT NOT NULL DEFAULT 'low',
    confidence    REAL NOT NULL DEFAULT 0,
    description   TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_analysis_findings_analysis_id ON analysis_findings(analysis_id);

-- Analysis classifications (14 class scores per analysis)
CREATE TABLE IF NOT EXISTS analysis_classifications (
    id            TEXT PRIMARY KEY,
    analysis_id   TEXT NOT NULL REFERENCES analysis_results(id) ON DELETE CASCADE,
    label         TEXT NOT NULL,
    label_ru      TEXT NOT NULL DEFAULT '',
    confidence    REAL NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_analysis_classifications_analysis_id ON analysis_classifications(analysis_id);
```

### 3.5 Новый файл: `backend/internal/repository/analysis_repository.go`

Реализация по паттерну проекта: `*sql.DB`, backtick SQL, `$1/$2`, `sql.ErrNoRows` → `errors.New("analysis not found")`, `defer rows.Close()`, `RowsAffected` check в Update.

Три struct в одном файле:
- `AnalysisResultRepo` — CRUD для analysis_results
- `AnalysisFindingRepo` — CreateBatch (INSERT в цикле внутри transaction), GetByAnalysisID
- `AnalysisClassificationRepo` — аналогично

Конструкторы возвращают интерфейс (как `MedicalImageRepository`):
```go
func NewAnalysisResultRepo(db *sql.DB) domain.AnalysisResultRepository { ... }
func NewAnalysisFindingRepo(db *sql.DB) domain.AnalysisFindingRepository { ... }
func NewAnalysisClassificationRepo(db *sql.DB) domain.AnalysisClassificationRepository { ... }
```

### 3.6 Новый файл: `backend/internal/usecase/analysis_usecase.go`

```go
type AnalysisUseCaseImpl struct {
    analysisRepo domain.AnalysisResultRepository
    findingRepo  domain.AnalysisFindingRepository
    classRepo    domain.AnalysisClassificationRepository
    imageRepo    domain.MedicalImageRepository
    patientRepo  domain.PatientRepository
    mlServiceURL string
    httpClient   *http.Client
}
```

Конструктор возвращает `domain.AnalysisUseCase`.

**Ключевой метод `StartAnalysis`:**
1. Получить image из `imageRepo.GetByID(req.ImageID)` → path к файлу
2. Прочитать файл с диска (`os.Open`)
3. Создать `AnalysisResult` со `status: "processing"`, сохранить в БД
4. Отправить HTTP POST multipart к `mlServiceURL/analyze` (файл + image_id)
5. Распарсить JSON-ответ от ML-сервиса
6. Если heatmap_base64 не nil — декодировать base64, сохранить как PNG в `uploads/analysis/{analysisID}/heatmap.png`
7. Создать `AnalysisFinding` записи через `findingRepo.CreateBatch`
9. Создать `AnalysisClassification` записи через `classRepo.CreateBatch`
10. Обновить `AnalysisResult` со `status: "completed"`, пути к файлам, processing_time
11. Вернуть `AnalysisResponse`

**При ошибке ML-сервиса**: обновить status="failed", записать error_message, вернуть ошибку.

**Метод `GetDashboardStats`**:
```sql
SELECT
    COUNT(*) as total,
    COUNT(*) FILTER (WHERE overall_classification = 'normal') as normal_count,
    COUNT(*) FILTER (WHERE overall_classification = 'pathology') as pathology_count,
    COALESCE(AVG(processing_time_ms), 0) as avg_time,
    COUNT(*) FILTER (WHERE created_at::date = CURRENT_DATE) as today
FROM analysis_results WHERE status = 'completed'
```
Плюс `SELECT COUNT(*) FROM patients` для totalPatients.

### 3.7 Новый файл: `backend/internal/handler/analysis_handler.go`

Следуем паттернам: `ErrorResponse{Error: err.Error()}`, `ShouldBindJSON`, `c.Param`, логи `log.Printf("[MethodName] ...")`.

```go
type AnalysisHandler struct {
    analysisUseCase domain.AnalysisUseCase
}

func NewAnalysisHandler(uc domain.AnalysisUseCase) *AnalysisHandler { ... }

// POST /api/analysis/analyze
func (h *AnalysisHandler) Analyze(c *gin.Context) { ... }

// GET /api/analysis/:id
func (h *AnalysisHandler) GetResult(c *gin.Context) { ... }

// GET /api/analysis/image/:imageId
func (h *AnalysisHandler) GetByImageID(c *gin.Context) { ... }

// GET /api/analysis/patient/:patientId
func (h *AnalysisHandler) GetByPatient(c *gin.Context) { ... }

// GET /api/analysis/all
func (h *AnalysisHandler) GetAll(c *gin.Context) { ... }

// GET /api/analysis/stats
func (h *AnalysisHandler) GetStats(c *gin.Context) { ... }

// GET /api/analysis/heatmap/:id — serve static PNG (Grad-CAM overlay)
func (h *AnalysisHandler) ServeHeatmap(c *gin.Context) { ... }
```

**Формат ответа** — обёрнутый в `gin.H{"success": true, "data": ...}` для совместимости с frontend `ApiResponse<T>`:
```go
c.JSON(http.StatusOK, gin.H{
    "success": true,
    "data":    response,
})
```

### 3.8 Изменить `backend/internal/config/config.go`

Добавить в struct `Config`:
```go
type MLServiceConfig struct {
    URL     string
    Timeout int
}
```

В `Load()`:
```go
mlTimeout, _ := strconv.Atoi(getEnv("ML_SERVICE_TIMEOUT", "120"))
// ...
MLService: MLServiceConfig{
    URL:     getEnv("ML_SERVICE_URL", "http://localhost:8000"),
    Timeout: mlTimeout,
},
```

### 3.9 Изменить `backend/cmd/api/main.go`

Добавить после существующего wiring (после `uploadHandler`):

```go
// Analysis layer
analysisResultRepo := repository.NewAnalysisResultRepo(db)
analysisFindingRepo := repository.NewAnalysisFindingRepo(db)
analysisClassRepo := repository.NewAnalysisClassificationRepo(db)
analysisUseCase := usecase.NewAnalysisUseCase(
    analysisResultRepo, analysisFindingRepo, analysisClassRepo,
    imageRepo, patientRepo,
    cfg.MLService.URL, cfg.MLService.Timeout,
)
analysisHandler := handler.NewAnalysisHandler(analysisUseCase)

// Analysis routes
analysis := api.Group("/analysis")
{
    analysis.POST("/analyze", authMiddleware.Authenticate(), analysisHandler.Analyze)
    analysis.GET("/stats", authMiddleware.Authenticate(), analysisHandler.GetStats)
    analysis.GET("/all", authMiddleware.Authenticate(), analysisHandler.GetAll)
    analysis.GET("/image/:imageId", authMiddleware.Authenticate(), analysisHandler.GetByImageID)
    analysis.GET("/patient/:patientId", authMiddleware.Authenticate(), analysisHandler.GetByPatient)
    analysis.GET("/heatmap/:id", analysisHandler.ServeHeatmap)
    analysis.GET("/:id", authMiddleware.Authenticate(), analysisHandler.GetResult)
}
```

**Важно**: `/stats`, `/all`, `/image/:imageId`, `/patient/:patientId` — ДО `/:id`, иначе gin поймает их как параметр `:id`.

---

## ФАЗА 4: Изменения фронтенда (2–3 дня) — ⬜ НЕ НАЧАТО → ветка `feature/analysis-frontend`

### 4.1 Переписать `frontend/src/types/analysis.ts`

```typescript
export interface AnalysisResult {
  id: string
  imageId: string
  patientId: string
  imageType: 'chest' | 'bone'
  typeConfidence: number
  overallClassification: 'normal' | 'pathology'
  heatmapUrl?: string
  processingTime: number
  status: 'pending' | 'processing' | 'completed' | 'failed'
  errorMessage?: string
  createdAt: string
  updatedAt: string
}

export interface AnalysisFinding {
  id: string
  analysisId: string
  type: string
  typeRu: string
  location: string
  severity: 'low' | 'medium' | 'high'
  confidence: number
  description: string
}

export interface AnalysisClassification {
  label: string
  labelRu: string
  confidence: number
}

export interface BoneResult {
  body_part: string
  body_part_ru: string
  body_part_confidence: number
  pathology_confidence: number
  is_abnormal: boolean
}

export interface AnalysisResponse {
  result: AnalysisResult
  findings: AnalysisFinding[]
  classifications: AnalysisClassification[]  // для chest
  boneResult?: BoneResult                    // для bone
}

export interface DashboardStats {
  totalPatients: number
  totalAnalyses: number
  normalCount: number
  pathologyCount: number
  avgProcessingTime: number
  todayAnalyses: number
}
```

### 4.2 Переписать `frontend/src/api/analysis.api.ts`

Следуем паттерну `patientsApi` — plain object, async methods, `ApiResponse<T>` unwrap:

```typescript
import api from './axios'
import { ApiResponse } from '@/types/api'
import { AnalysisResponse, AnalysisResult, DashboardStats } from '@/types/analysis'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

export const analysisApi = {
  analyzeImage: async (imageId: string, patientId: string): Promise<AnalysisResponse> => {
    const { data } = await api.post<ApiResponse<AnalysisResponse>>(
      '/analysis/analyze',
      { imageId, patientId }
    )
    return data.data!
  },

  getResult: async (id: string): Promise<AnalysisResponse> => {
    const { data } = await api.get<ApiResponse<AnalysisResponse>>(`/analysis/${id}`)
    return data.data!
  },

  getByImageId: async (imageId: string): Promise<AnalysisResponse> => {
    const { data } = await api.get<ApiResponse<AnalysisResponse>>(`/analysis/image/${imageId}`)
    return data.data!
  },

  getByPatientId: async (patientId: string): Promise<AnalysisResult[]> => {
    const { data } = await api.get<ApiResponse<AnalysisResult[]>>(`/analysis/patient/${patientId}`)
    return data.data!
  },

  getAll: async (): Promise<AnalysisResult[]> => {
    const { data } = await api.get<ApiResponse<AnalysisResult[]>>('/analysis/all')
    return data.data!
  },

  getStats: async (): Promise<DashboardStats> => {
    const { data } = await api.get<ApiResponse<DashboardStats>>('/analysis/stats')
    return data.data!
  },

  getHeatmapUrl: (analysisId: string): string => `${API_BASE}/analysis/heatmap/${analysisId}`,
}
```

### 4.3 Новый компонент: `frontend/src/components/medical/XRayViewer.tsx`

Основной визуальный компонент для защиты. Рендерит снимок с 3 переключаемыми слоями:

```typescript
interface XRayViewerProps {
  imageUrl: string                         // URL оригинального снимка
  heatmapUrl?: string                      // URL Grad-CAM хитмапа
  findings?: AnalysisFinding[]             // Для отображения меток
}
```

**Реализация:**
- `div` с `position: relative` как контейнер
- Оригинал: `<img>` как базовый слой
- Хитмап: `<img>` с `position: absolute`, `opacity` управляется `<Slider>` от antd (0–100%)
- Панель управления: `<Space>` с `<Switch label="Хитмап">`, `<Slider>`
- Использовать `react-zoom-pan-pinch` `TransformWrapper` / `TransformComponent` для зума/пана (уже установлен)

### 4.4 Новый компонент: `frontend/src/components/medical/ConfidenceChart.tsx`

Горизонтальные бары для 14 классов патологий:

```typescript
interface ConfidenceChartProps {
  classifications: AnalysisClassification[]
  threshold?: number  // default 0.5 — красная линия порога
}
```

**Реализация**: antd `<Progress>` для каждого класса, или `recharts` `<BarChart layout="vertical">`. Бары выше threshold — красные, ниже — зелёные. Вертикальная пунктирная линия на threshold.

### 4.5 Новый компонент: `frontend/src/components/medical/AnalysisCard.tsx`

Карточка результата анализа для списков:

```typescript
interface AnalysisCardProps {
  analysis: AnalysisResult
  onClick?: () => void
}
```

Показывает: тип снимка (Tag), статус (Tag с цветом), overall classification, processing time, дата. Использует antd `<Card className="medical-card medical-card-clickable">`.

### 4.6 Переписать `frontend/src/pages/Analysis.tsx`

**Полностью убрать**: `demoClassifications`, моковую логику с `index % length`.

**Новая логика:**
1. `useState` для `analyses: AnalysisResult[]`, `loading`, `selectedAnalysis: AnalysisResponse | null`
2. `useEffect` → `analysisApi.getAll()` при монтировании
3. Левая панель — список анализов (antd `<List>` с `<AnalysisCard>`)
4. Правая панель — детали выбранного анализа:
   - `<XRayViewer>` с хитмапом и сегментацией
   - `<ConfidenceChart>` с 14 классами
   - `<List>` findings с `<Tag color={severity}>` тегами
5. Пустое состояние — antd `<Empty description="Нет анализов">`

### 4.7 Переписать `frontend/src/pages/PatientDetailNew.tsx` — таб "AI Анализ"

В табе "AI Анализ" (уже есть как `<Tabs.TabPane>`):

1. Загрузить `analysisApi.getByPatientId(patientId)` при переключении на таб
2. Для каждого снимка пациента показать:
   - Если анализ есть — `<AnalysisCard>` + раскрывающийся `<XRayViewer>`
   - Если нет — кнопка `<Button type="primary" onClick={() => runAnalysis(imageId)}>Анализировать</Button>`
3. `runAnalysis` вызывает `analysisApi.analyzeImage(imageId, patientId)`, показывает `<Spin>` во время обработки
4. По завершении — показать результат inline

### 4.8 Переписать `frontend/src/pages/Dashboard.tsx`

**Убрать**: все импорты из `mockData.ts`.

**Новая логика:**
1. `useEffect` → параллельно: `analysisApi.getStats()` + `patientsApi.getPatients()` + `analysisApi.getAll()`
2. Карточки статистики (Row + Col + Card):
   - Всего пациентов → `stats.totalPatients`
   - Всего анализов → `stats.totalAnalyses`
   - Норма / Патология → `stats.normalCount` / `stats.pathologyCount`
   - Среднее время обработки → `stats.avgProcessingTime` мс
   - Анализов сегодня → `stats.todayAnalyses`
3. График (recharts `<PieChart>`) — соотношение норма/патология
4. Список последних 10 анализов — antd `<List>` с `<AnalysisCard>`

### 4.9 Удалить `frontend/src/utils/mockData.ts`

После того как Dashboard, ReportsSystem, ReportsPatients переписаны на реальные API — удалить полностью.

### 4.10 Обновить `frontend/src/utils/constants.ts`

Добавить:
```typescript
export const SEVERITY_COLORS = {
  low: 'green',
  medium: 'orange',
  high: 'red',
} as const

export const IMAGE_TYPE_LABELS = {
  chest: 'Грудная клетка',
  bone: 'Кости',
} as const

export const ANALYSIS_STATUS_LABELS = {
  pending: 'Ожидание',
  processing: 'Обработка',
  completed: 'Завершён',
  failed: 'Ошибка',
} as const

export const ANALYSIS_STATUS_COLORS = {
  pending: 'default',
  processing: 'processing',
  completed: 'success',
  failed: 'error',
} as const
```

---

## ФАЗА 5: Инфраструктура (1–2 дня) — ⬜ НЕ НАЧАТО → ветка `feature/docker`

### 5.1 `docker-compose.yml` (корень проекта)

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: medical_ai
      POSTGRES_USER: slava
      POSTGRES_PASSWORD: postgres
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U slava -d medical_ai"]
      interval: 5s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    ports:
      - "8080:8080"
    environment:
      DATABASE_URL: postgres://slava:postgres@postgres:5432/medical_ai?sslmode=disable
      JWT_SECRET: vkr-demo-secret-key-2025
      ML_SERVICE_URL: http://ml-service:8000
      ML_SERVICE_TIMEOUT: 120
      CORS_ALLOWED_ORIGINS: http://localhost:5173,http://localhost:3000
      GIN_MODE: release
    depends_on:
      postgres:
        condition: service_healthy
    volumes:
      - uploads:/app/uploads

  ml-service:
    build:
      context: ./ml-service
      dockerfile: Dockerfile
    ports:
      - "8000:8000"
    environment:
      ML_MODEL_DIR: /app/model_weights
      ML_DEVICE: cpu
    volumes:
      - ./ml-service/model_weights:/app/model_weights:ro
    deploy:
      resources:
        limits:
          memory: 4G

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
      args:
        VITE_API_URL: http://localhost:8080/api
    ports:
      - "3000:80"
    depends_on:
      - backend

volumes:
  pgdata:
  uploads:
```

### 5.2 `frontend/Dockerfile`

```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=http://localhost:8080/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### 5.3 `frontend/nginx.conf`

```nginx
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    # SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Proxy API requests to backend
    location /api/ {
        proxy_pass http://backend:8080/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 120s;
    }

    # Proxy uploaded files
    location /uploads/ {
        proxy_pass http://backend:8080/uploads/;
    }
}
```

---

## ФАЗА 6: Подготовка к защите (1–2 дня)

### 6.1 Демо-данные
- Подобрать 5–7 реальных chest X-ray из ChestX-ray14 (с known pathologies)
- Подобрать 2–3 bone X-ray из MURA
- Загрузить через UI для 2–3 тестовых пациентов
- Запустить анализ на каждом — убедиться что хитмапы и сегментация красивые

### 6.2 Скриншоты метрик из ноутбуков
- Confusion matrix для type classifier (из ноутбука 01)
- ROC-AUC кривые для 14 классов лёгких (из ноутбука 02)
- ROC curve + per-body-part AUC для костей (из ноутбука 03)
- Grad-CAM примеры из обоих ноутбуков (02 + 03)
- Сохранить как PNG для слайдов презентации

### 6.3 Диаграмма архитектуры
Нарисовать (draw.io, Figma или Mermaid):
```
┌─────────────────┐       ┌──────────────────┐       ┌─────────────────┐
│  React Frontend │──────▸│  Go Backend API  │──────▸│  Python ML       │
│  (Ant Design)   │◂──────│  (Gin, REST)     │◂──────│  Service         │
│  port 3000      │       │  port 8080       │       │  (FastAPI)       │
└─────────────────┘       └────────┬─────────┘       │  port 8000       │
                                   │                  │                  │
                                   ▼                  │  ┌────────────┐  │
                          ┌────────────────┐          │  │ ResNet50   │  │
                          │  PostgreSQL 16 │          │  │ DenseNet121│  │
                          │  port 5432     │          │  │ DenseNet169│  │
                          └────────────────┘          │  │ + Grad-CAM │  │
                                                      │  └────────────┘  │
                                                      └──────────────────┘
                          docker-compose: 4 сервиса
```

### 6.4 End-to-end тестовый сценарий

1. `docker-compose up --build` — все 4 сервиса стартуют без ошибок
2. Открыть `http://localhost:3000`, логин `doctor@test.com / password123`
3. Создать пациента "Иванов Иван", загрузить chest X-ray
4. Перейти на страницу пациента → таб "AI Анализ" → "Анализировать"
5. Ждать 2–5 секунд → появляется результат:
   - Тип: "Грудная клетка" (confidence 97%)
   - Патологии: список с confidence bars
   - XRayViewer: включить хитмап (slider opacity) — Grad-CAM подсвечивает зону патологии
6. Перейти на Dashboard — реальная статистика
7. Загрузить bone X-ray → анализ → тип "Кости":
   - Часть тела: "Запястье" (confidence 94%)
   - Патология: abnormal (confidence 87%)
   - Хитмап: подсветка зоны перелома/аномалии
8. Проверить что всё красиво отображается на экране проектора (увеличить масштаб)

---

## Порядок реализации

| # | Фаза | Что делаем | Время |
|---|---|---|---|
| 0 | Чистка | Баг-фиксы, удаление мусора, .gitignore | 0.5 дня |
| 1 | Обучение | 3 ноутбука в Kaggle: тип, лёгкие, кости → 3 файла .pth | 1–2 нед |
| 2 | ML-сервис | FastAPI + pipeline + Grad-CAM + Dockerfile | 3–4 дня |
| 3 | Бэкенд | Entities + repos + usecase + handler + routes | 2–3 дня |
| 4 | Фронтенд | XRayViewer + Analysis + Dashboard + PatientDetail | 2–3 дня |
| 5 | Docker | docker-compose + nginx + end-to-end тест | 1–2 дня |
| 6 | Защита | Демо-данные, метрики, диаграмма | 1–2 дня |

**Итого: ~3–4 недели**

---

## Что произведёт впечатление на защите

1. **Живое демо**: загрузка рентгена → 3 секунды → хитмап подсвечивает зону патологии для врача
2. **Explainable AI (Grad-CAM)**: "Вот куда смотрит нейросеть" — hot topic в медицинском AI. Работает и для лёгких, и для костей
3. **3-модельный каскадный пайплайн**: тип снимка → маршрутизация → специализированная модель патологий → Grad-CAM хитмап
4. **Два направления анализа**: 14 патологий лёгких (multi-label) + патологии костей (multi-task: часть тела + normal/abnormal)
5. **Научная строгость**: ROC-AUC по 14 классам, per-body-part AUC, сравнение 3 архитектур
6. **Микросервисная архитектура**: Go + Python + PostgreSQL + nginx + docker-compose
7. **Clean Architecture**: правильное разделение слоёв, dependency inversion, интерфейсы
