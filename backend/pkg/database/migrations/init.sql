-- Medical AI Database Schema
-- Полная схема базы данных для развёртывания

-- =====================================================
-- Таблица пользователей (врачи, медсёстры, админы)
-- =====================================================
CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name          TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'doctor',
    created_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Индекс для быстрого поиска по email
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- =====================================================
-- Таблица пациентов
-- =====================================================
CREATE TABLE IF NOT EXISTS patients (
    id                    TEXT PRIMARY KEY,
    full_name             TEXT NOT NULL,
    date_of_birth         DATE NOT NULL,
    gender                TEXT NOT NULL,
    medical_record_number TEXT UNIQUE NOT NULL,
    phone                 TEXT,
    email                 TEXT,
    address               TEXT,
    last_visit            TIMESTAMP,
    status                TEXT NOT NULL DEFAULT 'active',
    photo_url             TEXT,
    created_at            TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Индексы для поиска
CREATE INDEX IF NOT EXISTS idx_patients_full_name ON patients(full_name);
CREATE INDEX IF NOT EXISTS idx_patients_status ON patients(status);
CREATE INDEX IF NOT EXISTS idx_patients_medical_record_number ON patients(medical_record_number);

-- =====================================================
-- Таблица медицинских изображений
-- =====================================================
CREATE TABLE IF NOT EXISTS medical_images (
    id          TEXT PRIMARY KEY,
    patient_id  TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    file_name   TEXT NOT NULL,
    file_path   TEXT NOT NULL,
    file_size   INTEGER NOT NULL,
    mime_type   TEXT NOT NULL,
    image_type  TEXT NOT NULL DEFAULT 'xray',
    description TEXT,
    uploaded_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Индекс для получения изображений пациента
CREATE INDEX IF NOT EXISTS idx_medical_images_patient_id ON medical_images(patient_id);
CREATE INDEX IF NOT EXISTS idx_medical_images_uploaded_by ON medical_images(uploaded_by);

-- =====================================================
-- Тестовый пользователь (опционально)
-- Пароль: password123 (bcrypt hash)
-- =====================================================
INSERT INTO users (id, email, password_hash, name, role, created_at)
VALUES (
    'user_' || extract(epoch from now())::text,
    'doctor@test.com',
    '$2a$10$N9qo8uLOickgx2ZMRZoMy.MqrqQvpxPySlPuCy1.YHKLykfZH9.Oi',
    'Тестовый Доктор',
    'doctor',
    NOW()
) ON CONFLICT (email) DO NOTHING;
