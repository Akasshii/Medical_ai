#!/bin/bash

# Скрипт для добавления демо-данных: 3 пациента
# Для загрузки изображений используйте существующие файлы или скачайте примеры

API_URL="http://localhost:8080/api"
LOGIN_EMAIL="doctor@test.com"
LOGIN_PASSWORD="password123"

echo "============================================================"
echo "🏥 Добавление демо-данных в Medical AI"
echo "============================================================"

# Авторизация
echo ""
echo "🔐 Авторизация..."
TOKEN_RESPONSE=$(curl -s -X POST "$API_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$LOGIN_EMAIL\",\"password\":\"$LOGIN_PASSWORD\"}")

TOKEN=$(echo $TOKEN_RESPONSE | python3 -c "import sys, json; print(json.load(sys.stdin)['token'])" 2>/dev/null)

if [ -z "$TOKEN" ]; then
    echo "❌ Ошибка авторизации"
    exit 1
fi

echo "✅ Авторизация успешна"

# Массив пациентов
declare -a PATIENTS=(
    '{"fullName":"Иванов Иван Иванович","dateOfBirth":"1985-03-15","gender":"male","medicalRecordNumber":"MRN2024001","phone":"+79991234501","email":"ivanov@example.com","address":"г. Москва, ул. Ленина, д. 10, кв. 5","status":"active"}'
    '{"fullName":"Петрова Мария Сергеевна","dateOfBirth":"1992-07-22","gender":"female","medicalRecordNumber":"MRN2024002","phone":"+79991234502","email":"petrova@example.com","address":"г. Санкт-Петербург, пр. Невский, д. 25, кв. 12","status":"active"}'
    '{"fullName":"Смирнов Алексей Дмитриевич","dateOfBirth":"1978-11-05","gender":"male","medicalRecordNumber":"MRN2024003","phone":"+79991234503","email":"smirnov@example.com","address":"г. Казань, ул. Баумана, д. 30, кв. 8","status":"active"}'
)

CREATED_COUNT=0

# Создаем пациентов
for PATIENT_DATA in "${PATIENTS[@]}"
do
    FULL_NAME=$(echo $PATIENT_DATA | python3 -c "import sys, json; print(json.load(sys.stdin)['fullName'])" 2>/dev/null)

    echo ""
    echo "👤 Создание пациента: $FULL_NAME"

    PATIENT_RESPONSE=$(curl -s -X POST "$API_URL/patients" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "$PATIENT_DATA")

    PATIENT_ID=$(echo $PATIENT_RESPONSE | python3 -c "import sys, json; print(json.load(sys.stdin).get('id', ''))" 2>/dev/null)

    if [ ! -z "$PATIENT_ID" ]; then
        echo "✅ Пациент создан: ID=$PATIENT_ID"
        CREATED_COUNT=$((CREATED_COUNT + 1))

        echo "   ℹ️  Для загрузки рентгеновских снимков используйте UI"
        echo "   или команду: curl -X POST \"$API_URL/upload\" \\"
        echo "      -H \"Authorization: Bearer \$TOKEN\" \\"
        echo "      -F \"file=@/path/to/image.jpg\" \\"
        echo "      -F \"patientId=$PATIENT_ID\" \\"
        echo "      -F \"imageType=xray\" \\"
        echo "      -F \"description=Рентгеновский снимок\""
    else
        echo "❌ Ошибка создания пациента: $PATIENT_RESPONSE"
    fi
done

echo ""
echo "============================================================"
echo "✅ Готово! Создано $CREATED_COUNT пациентов"
echo "============================================================"
echo ""
echo "📱 Откройте http://localhost:3000 и посмотрите результат!"
echo ""
echo "💡 Подсказка: Загрузите рентгеновские снимки через UI на вкладке"
echo "   'Рентгеновские снимки' для каждого пациента, чтобы увидеть"
echo "   демо-версию AI-анализа на вкладке 'AI Анализ снимков'"
