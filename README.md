# Medical AI — Система анализа рентгеновских снимков

Веб-приложение для управления пациентами и AI-анализа медицинских изображений (рентгеновских снимков). Каскадный pipeline из 3 ML-моделей автоматически классифицирует тип снимка, обнаруживает патологии и генерирует Grad-CAM хитмапы для визуализации зон интереса.

## Описание проекта

**Medical AI** — комплексное решение для медицинских учреждений:
- Система управления пациентами (Electronic Health Records)
- Загрузка и хранение медицинских изображений (рентгеновские снимки)
- AI-анализ снимков с каскадным pipeline из 3 нейросетей
- Grad-CAM визуализация — подсветка зон, где модель обнаружила патологию
- Аутентификация и авторизация медицинского персонала

Проект построен на микросервисной архитектуре (Go + Python + React + PostgreSQL) с использованием принципов Clean Architecture.

## Каскадный pipeline анализа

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

**Модель 1 — Type Classifier (ResNet50):** бинарная классификация "грудная клетка" / "кости". Accuracy **99.97%**, AUC-ROC **0.9999**.

**Модель 2 — Chest Pathology Detector (DenseNet121):** multi-label классификация 14 патологий (CheXpert dataset, 107K снимков, image_size=512). Mean AUC-ROC **0.9127** (cross-institution: **0.9163**).

**Модель 3 — Bone Pathology Detector (DenseNet169):** multi-task модель — определение части тела (7 классов) + normal/abnormal. Обучена на MURA (Stanford, ~40K) + FracAtlas (~4K), image_size=512. Pathology AUC **0.8924**, body part accuracy **97.0%**.

**Grad-CAM** — техника визуализации, которая цепляется к последнему свёрточному слою классификатора и показывает, где именно модель обнаружила патологию. Дополнительного обучения не требует.

## Архитектура проекта

```
┌─────────────────┐       ┌──────────────────┐       ┌──────────────────┐
│  React Frontend │──────>│  Go Backend API  │──────>│  Python ML       │
│  (Ant Design)   │<──────│  (Gin, REST)     │<──────│  Service         │
│  port 3000      │       │  port 8080       │       │  (FastAPI)       │
└─────────────────┘       └────────┬─────────┘       │  port 8000       │
                                   │                  │                  │
                                   v                  │  ┌────────────┐  │
                          ┌────────────────┐          │  │ ResNet50   │  │
                          │  PostgreSQL 16 │          │  │ DenseNet121│  │
                          │  port 5432     │          │  │ DenseNet169│  │
                          └────────────────┘          │  │ + Grad-CAM │  │
                                                      │  └────────────┘  │
                                                      └──────────────────┘
                          docker-compose: 4 сервиса
```

### Структура проекта

```
Medical_ai/
├── backend/                          # Go API (Gin, Clean Architecture)
│   ├── cmd/api/main.go               # Точка входа, роутинг
│   ├── internal/
│   │   ├── config/                    # Конфигурация (.env)
│   │   ├── domain/                    # Доменные модели и интерфейсы
│   │   │   ├── user.go, patient.go, medical_image.go
│   │   │   ├── analysis.go           # Сущности анализа (result, finding, classification)
│   │   │   ├── repository.go         # Интерфейсы репозиториев
│   │   │   └── usecase.go            # Интерфейсы use case
│   │   ├── repository/               # Слой доступа к данным (PostgreSQL)
│   │   ├── usecase/                   # Бизнес-логика
│   │   │   └── analysis_usecase.go   # HTTP-клиент к ML-сервису
│   │   ├── handler/                   # HTTP обработчики
│   │   │   └── analysis_handler.go   # 7 эндпоинтов анализа
│   │   └── middleware/                # JWT auth, CORS
│   ├── pkg/
│   │   ├── database/                  # PostgreSQL + миграции
│   │   └── jwt/                       # JWT утилиты
│   ├── uploads/                       # Загруженные файлы
│   └── Dockerfile
│
├── ml-service/                        # Python FastAPI микросервис
│   ├── app/
│   │   ├── main.py                    # FastAPI, загрузка моделей при старте
│   │   ├── config.py                  # Pydantic Settings
│   │   ├── routers/
│   │   │   ├── analysis.py            # POST /analyze
│   │   │   └── health.py              # GET /health
│   │   ├── models/
│   │   │   ├── type_classifier.py     # ResNet50: chest/bone
│   │   │   ├── chest_pathology.py     # DenseNet121: 14 патологий + Grad-CAM
│   │   │   └── bone_pathology.py      # DenseNet169: часть тела + патология + Grad-CAM
│   │   ├── services/
│   │   │   ├── pipeline.py            # Оркестрация: тип → патологии → Grad-CAM
│   │   │   ├── preprocessing.py       # Ресайз, нормализация
│   │   │   └── postprocessing.py      # Хитмап overlay
│   │   └── utils/
│   │       ├── gradcam.py             # Grad-CAM для PyTorch
│   │       └── image_utils.py         # PIL/numpy хелперы
│   ├── model_weights/                 # .pth файлы (Docker volume)
│   ├── Dockerfile
│   └── requirements.txt
│
├── notebooks/                         # Обучение моделей (Kaggle)
│   ├── 01-type-classifier.ipynb       # Модель 1: chest/bone (ResNet50)
│   ├── 02-chest-pathology-detector-light.ipynb  # Модель 2: 14 патологий (DenseNet121)
│   ├── 03-bone-pathology.ipynb        # Модель 3: кости (DenseNet169)
│   ├── utils/                         # Утилиты для обучения
│   │   ├── tensorboard_utils.py       # Логирование метрик
│   │   ├── visualization.py           # ROC-кривые, confusion matrix
│   │   └── metrics.py                 # AUC-ROC, Dice, IoU
│   └── training_artifacts/            # Результаты обучения
│       ├── type_classifier/           # Графики, метрики, веса
│       ├── chest_pathology/
│       └── bone_pathology/
│
├── frontend/                          # React SPA
│   ├── src/
│   │   ├── api/                       # API клиенты (axios)
│   │   │   └── analysis.api.ts        # Эндпоинты анализа
│   │   ├── components/
│   │   │   ├── layout/                # MainLayout, Sidebar, Header
│   │   │   ├── ui/                    # LoadingSpinner
│   │   │   └── medical/               # XRayViewer, AnalysisCard, ConfidenceChart
│   │   ├── pages/                     # Dashboard, Patients, Analysis, ...
│   │   ├── types/                     # TypeScript типы
│   │   ├── store/                     # Zustand (auth)
│   │   └── styles/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
│
├── datasets/                          # Данные для обучения
├── docker-compose.yml                 # 4 сервиса: postgres, backend, ml-service, frontend
└── README.md
```

## Технологический стек

### Backend (Go)
| Технология | Назначение |
|---|---|
| Go 1.21+ | Основной язык backend |
| Gin | HTTP веб-фреймворк |
| PostgreSQL 16 | Реляционная база данных |
| JWT (golang-jwt) | Аутентификация |
| bcrypt | Хеширование паролей |
| google/uuid | Генерация UUID |

### ML-сервис (Python)
| Технология | Назначение |
|---|---|
| FastAPI | HTTP-сервер для инференса |
| PyTorch | Deep Learning фреймворк |
| torchvision | Предобученные модели (ResNet50, DenseNet121/169) |
| OpenCV | Обработка изображений, Grad-CAM overlay |
| Pillow | Загрузка и преобразование изображений |
| TensorBoard | Логирование метрик обучения |

### Frontend (React)
| Технология | Назначение |
|---|---|
| React 18 + TypeScript | UI фреймворк |
| Vite | Сборщик модулей |
| Ant Design 5 | Библиотека UI компонентов |
| Recharts | Графики и визуализация |
| Zustand | State management |
| Axios | HTTP клиент |
| react-zoom-pan-pinch | Зум и навигация по снимкам |

### Инфраструктура
| Технология | Назначение |
|---|---|
| Docker + docker-compose | Контейнеризация (4 сервиса) |
| nginx | Reverse proxy для frontend |
| Kaggle | GPU для обучения моделей |

## База данных

PostgreSQL 16 с 6 таблицами:

### Основные таблицы
- **users** — пользователи системы (doctor, nurse, admin)
- **patients** — пациенты с медицинскими данными
- **medical_images** — загруженные рентгеновские снимки

### Таблицы анализа
- **analysis_results** — результаты ML-анализа (тип снимка, overall classification, processing time, статус, путь к хитмапу)
- **analysis_findings** — обнаруженные патологии (тип, severity, confidence, описание)
- **analysis_classifications** — confidence scores по каждому из 14 классов патологий лёгких

## Функциональность

### Аутентификация и авторизация
- Регистрация / вход с JWT токенами (24 часа)
- Защищённые маршруты, middleware аутентификации
- Роли: врач, медсестра, администратор

### Управление пациентами (CRUD)
- Создание, просмотр, редактирование, удаление
- Фильтрация по статусу, поиск по ФИО
- Детальная карточка с вкладками (информация, история, изображения, AI-анализ)

### Загрузка медицинских изображений
- Drag & Drop загрузка (JPEG, PNG)
- Хранение в структуре `./uploads/{patientId}/`
- Просмотр в полноэкранном режиме, удаление

### AI-анализ снимков
- Запуск анализа кнопкой из карточки пациента
- Каскадный pipeline: тип снимка → специализированная модель → Grad-CAM
- **Грудная клетка**: 14 multi-label патологий с confidence bars
- **Кости**: определение части тела (7 классов) + normal/abnormal
- Grad-CAM хитмап с регулируемой прозрачностью (slider)
- Findings с уровнями severity (low/medium/high)
- Время обработки ~2-5 секунд

### Dashboard
- Статистика: всего пациентов, анализов, норма/патология
- Среднее время обработки, анализов сегодня
- График соотношения норма/патология
- Список последних анализов

### Безопасность
- Хеширование паролей (bcrypt)
- JWT для stateless аутентификации
- CORS политики
- Параметризованные SQL запросы
- Валидация входных данных

## Установка и запуск

### Требования
- **Docker** и **docker-compose** (рекомендуется)
- Либо: Go 1.21+, Node.js 18+, Python 3.11+, PostgreSQL 16+

### Запуск через Docker (рекомендуется)

```bash
# 1. Клонировать репозиторий
git clone <repository-url>
cd Medical_ai

# 2. Убедиться что веса моделей на месте
ls ml-service/model_weights/
# type_classifier.pth, chest_pathology.pth, bone_pathology.pth

# 3. Запустить все 4 сервиса
docker-compose up --build

# 4. Открыть http://localhost:3000
```

### Запуск для разработки (без Docker)

```bash
# 1. База данных
psql -U postgres -c "CREATE DATABASE medical_ai;"

# 2. Backend
cd backend
cp .env.example .env  # настроить переменные
go mod download
go build -o bin/server ./cmd/api
./bin/server  # http://localhost:8080

# 3. ML-сервис
cd ml-service
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000  # http://localhost:8000

# 4. Frontend
cd frontend
npm install
npm run dev  # http://localhost:3000
```

Также доступен скрипт `./START.sh` для автоматического запуска backend и frontend (без ML-сервиса).

## API Endpoints

### Authentication
```
POST   /api/auth/register        # Регистрация
POST   /api/auth/login           # Вход (получение JWT)
GET    /api/auth/me              # Текущий пользователь
```

### Patients (JWT required)
```
GET    /api/patients             # Список пациентов
POST   /api/patients             # Создать пациента
GET    /api/patients/:id         # Получить по ID
PUT    /api/patients/:id         # Обновить
DELETE /api/patients/:id         # Удалить
```

### Medical Images (JWT required)
```
POST   /api/upload                       # Загрузить изображение
GET    /api/upload/patient/:patientId    # Изображения пациента
GET    /api/upload/image/:id             # Получить файл (публичный)
DELETE /api/upload/image/:id             # Удалить
```

### Analysis (JWT required)
```
POST   /api/analysis/analyze             # Запустить AI-анализ снимка
GET    /api/analysis/stats               # Статистика для Dashboard
GET    /api/analysis/all                 # Все анализы
GET    /api/analysis/image/:imageId      # Анализ по изображению
GET    /api/analysis/patient/:patientId  # Анализы пациента
GET    /api/analysis/heatmap/:id         # Grad-CAM хитмап (публичный)
GET    /api/analysis/:id                 # Результат по ID
```

### ML Service (внутренний)
```
POST   /analyze       # Принимает изображение, возвращает результат pipeline
GET    /health         # Статус сервиса и загрузки моделей
```

## Обучение моделей

Обучение проводится в **Kaggle Notebooks** (GPU P100).

### Ноутбуки
| Ноутбук | Модель | Датасет | Целевые метрики | Факт |
|---|---|---|---|---|
| `01-type-classifier.ipynb` | ResNet50 | ChestX-ray14 + MURA | Accuracy > 98% | **99.97%** |
| `02-chest-pathology-detector-light.ipynb` | DenseNet121 | CheXpert (107K, 512×512) | Mean AUC > 0.80 | **0.9127** |
| `03-bone-pathology.ipynb` | DenseNet169 | MURA + FracAtlas (~44K, 512×512) | AUC > 0.85 | **0.8924** |

### Артефакты обучения

Каждый ноутбук сохраняет в `notebooks/training_artifacts/{experiment}/`:
- `plots/` — графики (training curves, ROC, confusion matrix, Grad-CAM примеры)
- `metrics/` — JSON с метриками (AUC, accuracy, F1, пороги)
- `model/` — веса модели (.pth) и конфигурация
- `tensorboard_logs/` — логи TensorBoard

```bash
# Просмотр TensorBoard локально
pip install tensorboard
tensorboard --logdir notebooks/training_artifacts/ --port 6006
```

### Скачивание артефактов из Kaggle

```bash
# Через API
./notebooks/download_kaggle_artifacts.sh

# Или вручную: Kaggle → Output → Download All → распаковать
```

## Патологии

### 14 классов грудной клетки (Модель 2, CheXpert)

| EN | RU | AUC | Severity |
|---|---|---|---|
| Pneumonia | Пневмония | 0.888 | high |
| Pneumothorax | Пневмоторакс | 0.899 | high |
| Fracture | Перелом | 0.926 | high |
| Edema | Отёк лёгких | 0.933 | high |
| Cardiomegaly | Кардиомегалия | 0.935 | medium |
| Pleural Effusion | Плевральный выпот | 0.910 | medium |
| Consolidation | Консолидация | 0.932 | medium |
| Lung Lesion | Образование в лёгком | 0.835 | medium |
| Lung Opacity | Затемнение в лёгком | 0.901 | medium |
| Atelectasis | Ателектаз | 0.903 | low |
| Enlarged Cardiomediastinum | Расширение средостения | 0.971 | low |
| Pleural Other | Другая патология плевры | 0.883 | low |
| No Finding | Норма | 0.901 | — |
| Support Devices | Медицинские устройства | 0.962 | — |

### 7 частей тела (Модель 3)
Локоть, палец, предплечье, кисть, плечевая кость, плечо, запястье

## Демонстрация

### Тестовый пользователь
- **Email:** `doctor@test.com`
- **Password:** `password123`

### Сценарий демо
1. Войти в систему → Dashboard с реальной статистикой
2. Создать пациента → загрузить рентген грудной клетки
3. Таб "AI Анализ" → нажать "Анализировать" → 2-5 сек
4. Результат: тип "Грудная клетка", список патологий с confidence bars
5. Включить Grad-CAM хитмап (slider) — подсветка зоны патологии
6. Загрузить рентген кости → анализ → часть тела + normal/abnormal + хитмап

### Демо-данные

```bash
./seed_demo_data.sh
```

## Устранение проблем

### docker-compose не стартует
```bash
# Проверить что порты свободны
lsof -ti:3000,5432,8000,8080

# Пересобрать с нуля
docker-compose down -v
docker-compose up --build
```

### ML-сервис не загружает модели
```bash
# Проверить наличие весов
ls -la ml-service/model_weights/*.pth

# Проверить логи
docker-compose logs ml-service
```

### CORS ошибки
В `backend/.env`:
```
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000,http://localhost:3001
```

### Изображения не загружаются
```bash
chmod -R 755 backend/uploads
# Лимит размера файла: 10MB
```

## Метрики проекта

- **Backend:** ~3000 строк Go
- **ML-сервис:** ~1500 строк Python
- **Frontend:** ~4000 строк TypeScript/React
- **Таблиц в БД:** 6
- **API эндпоинтов:** 20
- **ML моделей:** 3 (ResNet50 + DenseNet121 + DenseNet169)
- **Классов патологий:** 14 (лёгкие) + 2 (кости) + 7 (части тела)

## Лицензия

MIT License

---

**Важно:** AI-анализ предназначен для вспомогательной диагностики и не должен использоваться как единственный источник медицинского заключения. Все результаты должны быть подтверждены квалифицированным врачом-специалистом.
