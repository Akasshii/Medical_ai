# Medical AI - Инструкция по запуску

## Структура проекта

```
Medical_ai/
├── backend/          # Go backend с чистой архитектурой
│   ├── cmd/api/      # Точка входа
│   ├── internal/     # Внутренняя логика
│   ├── pkg/          # Утилиты
│   └── migrations/   # SQL миграции
└── frontend/         # React frontend
```

## Backend (Go + Gin + PostgreSQL)

### Запуск backend

```bash
cd backend

# 1. Установить зависимости (если еще не установлены)
go mod download

# 2. Проверить настройки в .env
cat .env

# 3. Скомпилировать и запустить
go build -o bin/server ./cmd/api/main.go
./bin/server
```

Backend запустится на **http://localhost:8080**

### API Endpoints

#### Auth
- `POST /api/auth/register` - Регистрация
- `POST /api/auth/login` - Вход
- `GET /api/auth/me` - Текущий пользователь (требует токен)

#### Patients (требуют токен)
- `GET /api/patients` - Список всех пациентов
- `POST /api/patients` - Создать пациента
- `GET /api/patients/:id` - Получить пациента
- `PUT /api/patients/:id` - Обновить пациента
- `DELETE /api/patients/:id` - Удалить пациента

### Примеры запросов

```bash
# Регистрация
curl -X POST http://localhost:8080/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"doctor@test.com","password":"password123","name":"Dr. Ivan Ivanov"}'

# Вход (получите токен)
curl -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"doctor@test.com","password":"password123"}'

# Получить список пациентов (используйте свой токен)
curl -X GET http://localhost:8080/api/patients \
  -H 'Authorization: Bearer YOUR_TOKEN_HERE'

# Создать пациента
curl -X POST http://localhost:8080/api/patients \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_TOKEN_HERE' \
  -d '{
    "fullName":"Петр Петров",
    "dateOfBirth":"1990-05-15",
    "gender":"male",
    "medicalRecordNumber":"MRN001",
    "phone":"+79991234567",
    "email":"patient@test.com",
    "address":"Москва, ул. Ленина, 1",
    "status":"active"
  }'
```

## Frontend (React + TypeScript + Vite)

### Запуск frontend

```bash
cd frontend

# 1. Установить зависимости (если еще не установлены)
npm install

# 2. Запустить dev-сервер
npm run dev
```

Frontend запустится на **http://localhost:5173**

## Полный запуск проекта

### Терминал 1: Backend
```bash
cd backend
./bin/server
```

### Терминал 2: Frontend
```bash
cd frontend
npm run dev
```

Откройте браузер: **http://localhost:5173**

## База данных

Используется PostgreSQL с существующими таблицами:

### users
- id (TEXT)
- email (TEXT)
- password_hash (TEXT)
- name (TEXT)
- role (TEXT)
- created_at (TIMESTAMP)

### patients
- id (TEXT)
- full_name (TEXT)
- date_of_birth (DATE)
- gender (TEXT)
- medical_record_number (TEXT)
- phone (TEXT, опционально)
- email (TEXT, опционально)
- address (TEXT, опционально)
- last_visit (TIMESTAMP, опционально)
- status (TEXT)
- photo_url (TEXT, опционально)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

## Возможные проблемы и решения

### Backend не запускается
1. Проверьте, что PostgreSQL запущен
2. Проверьте настройки в `.env` (особенно DB_USER и DB_NAME)
3. Убедитесь, что БД `medical_ai` существует

### CORS ошибки
- Убедитесь, что в `.env` указан правильный CORS_ALLOWED_ORIGINS
- По умолчанию: `http://localhost:5173`

### Frontend не может подключиться к backend
- Убедитесь, что backend запущен на порту 8080
- Проверьте файл `frontend/src/api/axios.ts`
