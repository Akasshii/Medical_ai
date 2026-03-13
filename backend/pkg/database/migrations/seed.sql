-- Medical AI — Demo Seed Data
-- Запуск: psql -d medical_ai -f seed.sql
-- Или:    sudo -u postgres psql -d medical_ai -f seed.sql

-- =====================================================
-- Очистка (в правильном порядке из-за FK)
-- =====================================================
DELETE FROM analysis_classifications;
DELETE FROM analysis_findings;
DELETE FROM analysis_results;
DELETE FROM medical_images;
DELETE FROM patients;
DELETE FROM users;

-- =====================================================
-- Тестовый пользователь (врач)
-- Логин: doctor@test.com / password123
-- =====================================================
INSERT INTO users (id, email, password_hash, name, role, created_at)
VALUES (
    'usr-001',
    'doctor@test.com',
    '$2a$10$N9qo8uLOickgx2ZMRZoMy.MqrqQvpxPySlPuCy1.YHKLykfZH9.Oi',
    'Тестовый Доктор',
    'doctor',
    NOW()
);

-- =====================================================
-- Пациенты (5 человек)
-- =====================================================
INSERT INTO patients (id, full_name, date_of_birth, gender, medical_record_number, phone, email, address, last_visit, status, created_at, updated_at)
VALUES
    ('pat-001', 'Иванов Иван Петрович',      '1985-03-15', 'male',   'MRN-2024-001', '+7 (999) 111-11-11', 'ivanov@mail.ru',    'г. Москва, ул. Ленина, д. 10',      NOW(), 'active', NOW(), NOW()),
    ('pat-002', 'Петрова Анна Сергеевна',     '1972-07-22', 'female', 'MRN-2024-002', '+7 (999) 222-22-22', 'petrova@mail.ru',   'г. Москва, ул. Пушкина, д. 5',      NOW(), 'active', NOW(), NOW()),
    ('pat-003', 'Сидоров Алексей Михайлович',  '1990-11-08', 'male',   'MRN-2024-003', '+7 (999) 333-33-33', 'sidorov@mail.ru',   'г. Москва, ул. Гагарина, д. 23',    NOW(), 'active', NOW(), NOW()),
    ('pat-004', 'Козлова Мария Александровна', '1968-01-30', 'female', 'MRN-2024-004', '+7 (999) 444-44-44', 'kozlova@mail.ru',   'г. Москва, ул. Чехова, д. 7',       NOW(), 'active', NOW(), NOW()),
    ('pat-005', 'Морозов Дмитрий Васильевич',  '1995-09-12', 'male',   'MRN-2024-005', '+7 (999) 555-55-55', 'morozov@mail.ru',   'г. Москва, ул. Толстого, д. 15',    NOW(), 'active', NOW(), NOW());

-- =====================================================
-- Готово
-- =====================================================
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '=== Demo Seed завершён ===';
    RAISE NOTICE 'Создано:';
    RAISE NOTICE '  1 пользователь (doctor@test.com / password123)';
    RAISE NOTICE '  5 пациентов';
    RAISE NOTICE '';
    RAISE NOTICE 'Загрузите снимки через UI и анализ запустится автоматически.';
END $$;
