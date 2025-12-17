#!/usr/bin/env python3
"""
Скрипт для добавления демо-данных: 3 пациента с рентгеновскими снимками
"""

import requests
import json
from datetime import datetime, timedelta
import random
import os
from pathlib import Path

# Конфигурация
API_URL = "http://localhost:8080/api"
LOGIN_EMAIL = "doctor@test.com"
LOGIN_PASSWORD = "password123"

# Демо-данные пациентов
DEMO_PATIENTS = [
    {
        "fullName": "Иванов Иван Иванович",
        "dateOfBirth": "1985-03-15",
        "gender": "male",
        "medicalRecordNumber": "MRN2024001",
        "phone": "+79991234501",
        "email": "ivanov@example.com",
        "address": "г. Москва, ул. Ленина, д. 10, кв. 5",
        "status": "active"
    },
    {
        "fullName": "Петрова Мария Сергеевна",
        "dateOfBirth": "1992-07-22",
        "gender": "female",
        "medicalRecordNumber": "MRN2024002",
        "phone": "+79991234502",
        "email": "petrova@example.com",
        "address": "г. Санкт-Петербург, пр. Невский, д. 25, кв. 12",
        "status": "active"
    },
    {
        "fullName": "Смирнов Алексей Дмитриевич",
        "dateOfBirth": "1978-11-05",
        "gender": "male",
        "medicalRecordNumber": "MRN2024003",
        "phone": "+79991234503",
        "email": "smirnov@example.com",
        "address": "г. Казань, ул. Баумана, д. 30, кв. 8",
        "status": "active"
    }
]

def login():
    """Авторизация в системе"""
    print("🔐 Авторизация...")
    response = requests.post(
        f"{API_URL}/auth/login",
        json={"email": LOGIN_EMAIL, "password": LOGIN_PASSWORD}
    )

    if response.status_code == 200:
        data = response.json()
        token = data["token"]
        print(f"✅ Авторизация успешна")
        return token
    else:
        print(f"❌ Ошибка авторизации: {response.text}")
        return None

def create_patient(token, patient_data):
    """Создание пациента"""
    print(f"\n👤 Создание пациента: {patient_data['fullName']}")

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }

    response = requests.post(
        f"{API_URL}/patients",
        headers=headers,
        json=patient_data
    )

    if response.status_code == 201:
        patient = response.json()
        print(f"✅ Пациент создан: ID={patient['id']}")
        return patient
    else:
        print(f"❌ Ошибка создания пациента: {response.text}")
        return None

def create_demo_image(width=800, height=600):
    """Создание демо-изображения (простой градиент)"""
    try:
        from PIL import Image, ImageDraw, ImageFont

        # Создаем изображение с градиентом
        img = Image.new('RGB', (width, height), color='black')
        draw = ImageDraw.Draw(img)

        # Рисуем градиент
        for y in range(height):
            gray = int(255 * (y / height))
            draw.line([(0, y), (width, y)], fill=(gray, gray, gray))

        # Добавляем текст
        try:
            font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 48)
        except:
            font = ImageFont.load_default()

        text = "DEMO X-RAY"
        # Получаем размер текста
        bbox = draw.textbbox((0, 0), text, font=font)
        text_width = bbox[2] - bbox[0]
        text_height = bbox[3] - bbox[1]

        text_x = (width - text_width) // 2
        text_y = (height - text_height) // 2

        draw.text((text_x, text_y), text, fill='white', font=font)

        return img
    except ImportError:
        print("⚠️  Pillow не установлен. Используйте: pip install Pillow")
        return None

def upload_demo_images(token, patient_id, count=2):
    """Загрузка демо-изображений для пациента"""
    print(f"\n📸 Загрузка {count} рентгеновских снимков...")

    headers = {
        "Authorization": f"Bearer {token}"
    }

    temp_dir = Path("/tmp/medical_ai_demo")
    temp_dir.mkdir(exist_ok=True)

    uploaded_count = 0
    for i in range(count):
        # Создаем демо-изображение
        img = create_demo_image()
        if not img:
            print("⚠️  Пропускаем создание изображения")
            continue

        # Сохраняем во временный файл
        img_path = temp_dir / f"demo_xray_{i+1}.jpg"
        img.save(img_path, 'JPEG', quality=90)

        # Загружаем на сервер
        with open(img_path, 'rb') as f:
            files = {
                'file': (f'xray_{i+1}.jpg', f, 'image/jpeg')
            }
            data = {
                'patientId': patient_id,
                'imageType': 'xray',
                'description': f'Рентгеновский снимок #{i+1}'
            }

            response = requests.post(
                f"{API_URL}/upload",
                headers=headers,
                files=files,
                data=data
            )

            if response.status_code == 201:
                uploaded_count += 1
                print(f"  ✅ Снимок {i+1}/{count} загружен")
            else:
                print(f"  ❌ Ошибка загрузки снимка {i+1}: {response.text}")

        # Удаляем временный файл
        img_path.unlink()

    print(f"✅ Загружено {uploaded_count} из {count} снимков")
    return uploaded_count

def main():
    """Основная функция"""
    print("=" * 60)
    print("🏥 Добавление демо-данных в Medical AI")
    print("=" * 60)

    # Проверяем, что Pillow установлен
    try:
        from PIL import Image
    except ImportError:
        print("\n❌ Ошибка: библиотека Pillow не установлена")
        print("Установите её командой: pip install Pillow")
        return

    # Авторизация
    token = login()
    if not token:
        return

    # Создаем пациентов и загружаем снимки
    created_patients = []
    for patient_data in DEMO_PATIENTS:
        patient = create_patient(token, patient_data)
        if patient:
            created_patients.append(patient)
            # Загружаем 2-3 снимка для каждого пациента
            num_images = random.randint(2, 3)
            upload_demo_images(token, patient['id'], num_images)

    print("\n" + "=" * 60)
    print(f"✅ Готово! Создано {len(created_patients)} пациентов с рентгеновскими снимками")
    print("=" * 60)
    print("\n📱 Откройте http://localhost:3000 и посмотрите результат!")

if __name__ == "__main__":
    main()
