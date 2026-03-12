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
-- Таблица результатов AI-анализа
-- =====================================================
CREATE TABLE IF NOT EXISTS analysis_results (
    id                  TEXT PRIMARY KEY,
    image_id            TEXT NOT NULL REFERENCES medical_images(id) ON DELETE CASCADE,
    patient_id          TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    image_type          TEXT NOT NULL DEFAULT '',
    overall_classification TEXT NOT NULL DEFAULT '',
    heatmap_path        TEXT,
    processing_time_ms  INTEGER NOT NULL DEFAULT 0,
    status              TEXT NOT NULL DEFAULT 'processing',
    error_message       TEXT,
    created_at          TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analysis_results_image_id ON analysis_results(image_id);
CREATE INDEX IF NOT EXISTS idx_analysis_results_patient_id ON analysis_results(patient_id);
CREATE INDEX IF NOT EXISTS idx_analysis_results_status ON analysis_results(status);

-- =====================================================
-- Таблица находок (findings) анализа
-- =====================================================
CREATE TABLE IF NOT EXISTS analysis_findings (
    id            TEXT PRIMARY KEY,
    analysis_id   TEXT NOT NULL REFERENCES analysis_results(id) ON DELETE CASCADE,
    type          TEXT NOT NULL,
    type_ru       TEXT NOT NULL DEFAULT '',
    severity      TEXT NOT NULL DEFAULT 'low',
    confidence    DOUBLE PRECISION NOT NULL DEFAULT 0,
    description   TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_analysis_findings_analysis_id ON analysis_findings(analysis_id);

-- =====================================================
-- Таблица классификаций (confidence scores по каждому классу)
-- =====================================================
CREATE TABLE IF NOT EXISTS analysis_classifications (
    id            TEXT PRIMARY KEY,
    analysis_id   TEXT NOT NULL REFERENCES analysis_results(id) ON DELETE CASCADE,
    class_name    TEXT NOT NULL,
    class_name_ru TEXT NOT NULL DEFAULT '',
    confidence    DOUBLE PRECISION NOT NULL DEFAULT 0,
    threshold     DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    is_positive   BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_analysis_classifications_analysis_id ON analysis_classifications(analysis_id);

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
