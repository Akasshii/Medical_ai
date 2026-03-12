#!/bin/bash

echo "🚀 Запуск Medical AI Application..."
echo ""

# Цвета для вывода
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

MODE=${1:-docker}

if [ "$MODE" = "docker" ]; then
    echo -e "${BLUE}Режим: Docker Compose${NC}"
    echo ""

    # Проверка Docker
    if ! command -v docker &> /dev/null; then
        echo -e "${RED}❌ Docker не установлен${NC}"
        exit 1
    fi
    echo -e "${GREEN}✅ Docker установлен${NC}"

    # Проверка весов моделей
    if [ ! -f "ml-service/model_weights/type_classifier.pth" ]; then
        echo -e "${RED}❌ Веса моделей не найдены в ml-service/model_weights/${NC}"
        echo -e "${YELLOW}   Скопируйте веса:${NC}"
        echo "   cp notebooks/training_artifacts/type_classifier/model/type_classifier.pth ml-service/model_weights/"
        echo "   cp notebooks/training_artifacts/chest_pathology/second_checpoint/model/checkpoint_best.pth ml-service/model_weights/chest_pathology.pth"
        echo "   cp notebooks/training_artifacts/bone_pathology/model/bone_pathology.pth ml-service/model_weights/"
        exit 1
    fi
    echo -e "${GREEN}✅ Веса моделей найдены${NC}"

    echo ""
    echo -e "${BLUE}Сборка и запуск контейнеров...${NC}"
    docker-compose up --build -d

    echo ""
    echo -e "${YELLOW}⏳ Ожидание запуска сервисов...${NC}"
    echo "   ML-сервис загружает 3 модели — это может занять 30-60 секунд"
    echo ""

    # Ждём ml-service healthcheck
    for i in $(seq 1 60); do
        if curl -s http://localhost:8000/health >/dev/null 2>&1; then
            echo -e "${GREEN}✅ ML-сервис готов${NC}"
            break
        fi
        if [ $i -eq 60 ]; then
            echo -e "${RED}❌ ML-сервис не запустился за 60 сек. Проверьте логи:${NC}"
            echo "   docker-compose logs ml-service"
            exit 1
        fi
        sleep 1
    done

    # Ждём backend
    for i in $(seq 1 30); do
        if curl -s http://localhost:8080/api/health >/dev/null 2>&1; then
            echo -e "${GREEN}✅ Backend готов${NC}"
            break
        fi
        if [ $i -eq 30 ]; then
            echo -e "${RED}❌ Backend не запустился. Логи:${NC}"
            echo "   docker-compose logs backend"
            exit 1
        fi
        sleep 1
    done

    # Проверяем frontend
    for i in $(seq 1 15); do
        if curl -s http://localhost:3000 >/dev/null 2>&1; then
            echo -e "${GREEN}✅ Frontend готов${NC}"
            break
        fi
        if [ $i -eq 15 ]; then
            echo -e "${RED}❌ Frontend не запустился. Логи:${NC}"
            echo "   docker-compose logs frontend"
            exit 1
        fi
        sleep 1
    done

elif [ "$MODE" = "local" ]; then
    echo -e "${BLUE}Режим: Локальный (без Docker)${NC}"
    echo ""

    # Проверка Go
    if ! command -v go &> /dev/null; then
        echo -e "${RED}❌ Go не установлен${NC}"
        exit 1
    fi
    echo -e "${GREEN}✅ Go: $(go version)${NC}"

    # Проверка Node.js
    if ! command -v node &> /dev/null; then
        echo -e "${RED}❌ Node.js не установлен${NC}"
        exit 1
    fi
    echo -e "${GREEN}✅ Node.js: $(node -v)${NC}"

    # Проверка PostgreSQL
    if ! psql -d medical_ai -c "SELECT 1" >/dev/null 2>&1; then
        echo -e "${RED}❌ PostgreSQL не доступен или база medical_ai не существует${NC}"
        echo -e "${YELLOW}   Создайте базу: createdb medical_ai${NC}"
        echo -e "${YELLOW}   Примените миграции: psql -d medical_ai -f backend/pkg/database/migrations/init.sql${NC}"
        exit 1
    fi
    echo -e "${GREEN}✅ PostgreSQL доступен${NC}"

    # Проверка Python venv для ml-service
    if [ ! -d "ml-service/venv" ]; then
        echo -e "${YELLOW}⚠️  Python venv не найден. Создайте:${NC}"
        echo "   cd ml-service && python3 -m venv venv && source venv/bin/activate && pip install -r requirements.txt"
        exit 1
    fi
    echo -e "${GREEN}✅ ML-сервис venv найден${NC}"

    echo ""

    # Убиваем старые процессы
    pkill -f "bin/server" 2>/dev/null
    pkill -f "uvicorn" 2>/dev/null
    pkill -f "vite" 2>/dev/null
    sleep 1

    # Запуск ML-сервиса
    echo -e "${BLUE}1. Запуск ML-сервиса...${NC}"
    cd ml-service
    source venv/bin/activate
    uvicorn app.main:app --host 0.0.0.0 --port 8000 > ../ml-service.log 2>&1 &
    ML_PID=$!
    cd ..
    echo -e "${GREEN}✅ ML-сервис запущен (PID: $ML_PID)${NC}"

    # Запуск Backend
    echo -e "${BLUE}2. Запуск Backend...${NC}"
    cd backend
    if ! go build -o bin/server ./cmd/api/main.go; then
        echo -e "${RED}❌ Ошибка компиляции backend${NC}"
        exit 1
    fi
    ML_SERVICE_URL=http://localhost:8000 ./bin/server > ../backend.log 2>&1 &
    BACKEND_PID=$!
    cd ..
    echo -e "${GREEN}✅ Backend запущен (PID: $BACKEND_PID)${NC}"

    # Запуск Frontend
    echo -e "${BLUE}3. Запуск Frontend...${NC}"
    cd frontend
    if [ ! -d "node_modules" ]; then
        echo "📦 Установка зависимостей..."
        npm install
    fi
    npm run dev > ../frontend.log 2>&1 &
    FRONTEND_PID=$!
    cd ..
    echo -e "${GREEN}✅ Frontend запущен (PID: $FRONTEND_PID)${NC}"

    # Ждём запуска
    echo ""
    echo -e "${YELLOW}⏳ Ожидание запуска сервисов...${NC}"
    sleep 10
else
    echo -e "${RED}❌ Неизвестный режим: $MODE${NC}"
    echo "Использование: ./START.sh [docker|local]"
    echo "  docker (по умолчанию) — запуск через Docker Compose"
    echo "  local                 — запуск напрямую (Go + Node + Python)"
    exit 1
fi

echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}🎉 Medical AI запущен!${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "${BLUE}📱 Frontend:${NC}    http://localhost:3000"
echo -e "${BLUE}🔧 Backend:${NC}     http://localhost:8080"
echo -e "${BLUE}🤖 ML-сервис:${NC}   http://localhost:8000"
echo -e "${BLUE}💉 Health:${NC}      http://localhost:8000/health"
echo ""
echo -e "${BLUE}👤 Тестовый пользователь:${NC}"
echo "   Email:    doctor@test.com"
echo "   Password: password123"
echo ""
echo -e "${BLUE}📋 Управление:${NC}"
echo "   Остановить: ./STOP.sh"
if [ "$MODE" = "docker" ]; then
    echo "   Логи:       docker-compose logs -f [backend|ml-service|frontend|postgres]"
else
    echo "   Логи:       tail -f backend.log | ml-service.log | frontend.log"
fi
echo "   Демо-данные: ./seed_demo_data.sh"
echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
