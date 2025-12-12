# Medical AI Backend

Backend приложение для медицинского персонала на Go с чистой архитектурой.

## Архитектура

Проект использует чистую архитектуру (Clean Architecture):

```
backend/
├── cmd/api/              # Точка входа приложения
├── internal/
│   ├── domain/          # Модели данных и бизнес-сущности
│   ├── repository/      # Слой работы с БД
│   ├── usecase/         # Бизнес-логика
│   ├── handler/         # HTTP handlers
│   ├── middleware/      # Middleware (auth, cors)
│   └── config/          # Конфигурация
├── pkg/
│   ├── database/        # Подключение к PostgreSQL
│   └── jwt/            # JWT авторизация
└── migrations/          # SQL миграции
```

## Технологии

- **Gin** - HTTP фреймворк
- **PostgreSQL** - База данных
- **JWT** - Аутентификация
- **bcrypt** - Хеширование паролей

## Быстрый старт

### 1. Установка зависимостей

```bash
cd backend
go mod download
```

### 2. Настройка PostgreSQL

Создайте базу данных:

```bash
createdb medical_ai
```

Или через psql:

```sql
CREATE DATABASE medical_ai;
```

### 3. Настройка .env

Скопируйте `.env.example` в `.env` и укажите настройки:

```bash
cp .env.example .env
```

Отредактируйте `.env` и укажите свой пароль от PostgreSQL.

### 4. Запуск миграций

```bash
cd migrations
export DB_PASSWORD=your_postgres_password
./run_migrations.sh
```

Или вручную:

```bash
psql -U postgres -d medical_ai -f migrations/001_create_users_table.sql
psql -U postgres -d medical_ai -f migrations/002_create_patients_table.sql
```

### 5. Запуск сервера

```bash
cd backend
go run cmd/api/main.go
```

Сервер запустится на `http://localhost:8080`

## API Endpoints

### Auth

- `POST /api/auth/register` - Регистрация
- `POST /api/auth/login` - Вход
- `GET /api/auth/me` - Получить текущего пользователя (требует авторизации)

### Patients

Все endpoints требуют авторизации (Bearer token в заголовке Authorization)

- `GET /api/patients` - Получить всех пациентов
- `POST /api/patients` - Создать пациента
- `GET /api/patients/:id` - Получить пациента по ID
- `PUT /api/patients/:id` - Обновить пациента
- `DELETE /api/patients/:id` - Удалить пациента

## Примеры запросов

### Регистрация

```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "doctor@example.com",
    "password": "password123",
    "firstName": "Иван",
    "lastName": "Иванов"
  }'
```

### Вход

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "doctor@example.com",
    "password": "password123"
  }'
```

### Создание пациента

```bash
curl -X POST http://localhost:8080/api/patients \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "firstName": "Петр",
    "lastName": "Петров",
    "dateOfBirth": "1990-05-15",
    "gender": "male",
    "phone": "+7 999 123 45 67",
    "email": "patient@example.com",
    "bloodType": "A+"
  }'
```

## Разработка

### Структура слоев

1. **Domain** - бизнес-сущности и модели
2. **Repository** - работа с БД (SQL запросы)
3. **UseCase** - бизнес-логика
4. **Handler** - обработка HTTP запросов
5. **Middleware** - промежуточная обработка (аутентификация, CORS)

### Добавление нового функционала

1. Создайте модель в `internal/domain/`
2. Создайте репозиторий в `internal/repository/`
3. Создайте use case в `internal/usecase/`
4. Создайте handler в `internal/handler/`
5. Зарегистрируйте роуты в `cmd/api/main.go`
