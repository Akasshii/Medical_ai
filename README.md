# Medical AI - MVP для медицинского персонала

Минимальная рабочая версия (MVP) приложения для управления пациентами для медицинского персонала.

## Технологии

### Backend
- **Go 1.21+** - язык программирования
- **Gin** - HTTP фреймворк
- **PostgreSQL 16** - база данных
- **JWT** - аутентификация
- **bcrypt** - хеширование паролей

### Frontend
- **React 18** - UI библиотека
- **TypeScript** - типизация
- **Vite** - сборщик
- **Ant Design** - UI компоненты
- **Axios** - HTTP клиент
- **Zustand** - state management

## Функциональность MVP

### Реализовано
- ✅ Регистрация и вход пользователей (врачи)
- ✅ JWT аутентификация
- ✅ CRUD операции с пациентами:
  - Создание пациента
  - Просмотр списка пациентов
  - Просмотр деталей пациента
  - Обновление данных пациента
  - Удаление пациента
- ✅ Загрузка фото пациента (поле photoUrl)
- ✅ Медицинская карта пациента
- ✅ CORS настроен для локальной разработки

### Поля пациента
- ФИО (fullName)
- Дата рождения (dateOfBirth)
- Пол (gender)
- Медицинский номер (medicalRecordNumber)
- Телефон (опционально)
- Email (опционально)
- Адрес (опционально)
- Статус (active/archived)
- Фото (опционально)
- Дата последнего визита (опционально)

## 🚀 Быстрый старт (самый простой способ)

```bash
# Запустить всё одной командой
./START.sh
```

Скрипт автоматически:
- ✅ Проверит окружение (Go, Node.js, PostgreSQL)
- ✅ Скомпилирует и запустит backend
- ✅ Установит зависимости и запустит frontend
- ✅ Покажет все нужные ссылки

**Остановить всё:**
```bash
./STOP.sh
```

## 📱 Доступ к приложению

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8080
- **Health check:** http://localhost:8080/health

**Тестовый пользователь:**
- Email: `doctor@test.com`
- Password: `password123`

## 🛠️ Ручной запуск (если нужен больший контроль)

### 1. Запуск Backend

```bash
cd backend
go build -o bin/server ./cmd/api/main.go
./bin/server
```

Backend будет доступен на **http://localhost:8080**

### 2. Запуск Frontend

```bash
cd frontend
npm install  # только первый раз
npm run dev
```

Frontend будет доступен на **http://localhost:3000**

## API Endpoints

### Auth
```
POST   /api/auth/register   - Регистрация
POST   /api/auth/login      - Вход
GET    /api/auth/me         - Текущий пользователь (требует токен)
```

### Patients (требуют токен)
```
GET    /api/patients        - Список всех пациентов
POST   /api/patients        - Создать пациента
GET    /api/patients/:id    - Получить пациента
PUT    /api/patients/:id    - Обновить пациента
DELETE /api/patients/:id    - Удалить пациента
```

## Структура проекта

```
Medical_ai/
├── backend/                    # Go backend
│   ├── cmd/api/               # Точка входа
│   │   └── main.go
│   ├── internal/              # Внутренняя логика
│   │   ├── domain/           # Модели данных
│   │   ├── repository/       # Работа с БД
│   │   ├── usecase/          # Бизнес-логика
│   │   ├── handler/          # HTTP handlers
│   │   ├── middleware/       # Auth, CORS
│   │   └── config/           # Конфигурация
│   ├── pkg/                  # Утилиты
│   │   ├── database/         # PostgreSQL
│   │   └── jwt/              # JWT manager
│   ├── migrations/           # SQL миграции
│   ├── .env                  # Настройки
│   └── go.mod
│
├── frontend/                  # React frontend
│   ├── src/
│   │   ├── api/              # API клиенты
│   │   ├── components/       # React компоненты
│   │   ├── pages/            # Страницы
│   │   ├── types/            # TypeScript типы
│   │   └── store/            # Zustand store
│   └── package.json
│
├── START.md                   # Подробная инструкция
└── README.md                  # Этот файл
```

## База данных

PostgreSQL с двумя таблицами:

### users
```sql
id            TEXT PRIMARY KEY
email         TEXT UNIQUE NOT NULL
password_hash TEXT NOT NULL
name          TEXT NOT NULL
role          TEXT NOT NULL
created_at    TIMESTAMP NOT NULL
```

### patients
```sql
id                    TEXT PRIMARY KEY
full_name             TEXT NOT NULL
date_of_birth         DATE NOT NULL
gender                TEXT NOT NULL
medical_record_number TEXT UNIQUE NOT NULL
phone                 TEXT
email                 TEXT
address               TEXT
last_visit            TIMESTAMP
status                TEXT NOT NULL
photo_url             TEXT
created_at            TIMESTAMP NOT NULL
updated_at            TIMESTAMP NOT NULL
```

## Следующие шаги для развития

- [ ] Добавить роли и permissions (врач, медсестра, администратор)
- [ ] Реализовать загрузку файлов на сервер
- [ ] Добавить медицинскую историю/записи для пациентов
- [ ] Реализовать поиск и фильтрацию пациентов
- [ ] Добавить пагинацию для больших списков
- [ ] Реализовать экспорт данных (PDF, Excel)
- [ ] Добавить аналитику и статистику
- [ ] Настроить CI/CD
- [ ] Добавить Docker для простого деплоя
- [ ] Добавить тесты (unit, integration)

## Проблемы и решения

См. файл `START.md` для подробных инструкций по устранению проблем.

## Лицензия

MIT
