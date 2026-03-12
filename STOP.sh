#!/bin/bash

echo "🛑 Остановка Medical AI Application..."

# Цвета
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

MODE=${1:-docker}

if [ "$MODE" = "docker" ]; then
    echo -e "${BLUE}Режим: Docker Compose${NC}"
    echo ""

    docker-compose down
    echo -e "${GREEN}✅ Все контейнеры остановлены${NC}"

    # Опционально удалить volumes
    if [ "$2" = "--clean" ]; then
        echo ""
        echo -e "${RED}Удаление volumes (БД и uploads)...${NC}"
        docker-compose down -v
        echo -e "${GREEN}✅ Volumes удалены${NC}"
    fi

elif [ "$MODE" = "local" ]; then
    echo -e "${BLUE}Режим: Локальный${NC}"
    echo ""

    # Останавливаем backend
    pkill -f "bin/server" 2>/dev/null
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Backend остановлен${NC}"
    else
        echo -e "${RED}ℹ️  Backend не был запущен${NC}"
    fi

    # Останавливаем ML-сервис
    pkill -f "uvicorn" 2>/dev/null
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ ML-сервис остановлен${NC}"
    else
        echo -e "${RED}ℹ️  ML-сервис не был запущен${NC}"
    fi

    # Останавливаем frontend
    pkill -f "vite" 2>/dev/null
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Frontend остановлен${NC}"
    else
        echo -e "${RED}ℹ️  Frontend не был запущен${NC}"
    fi

    pkill -f "npm run dev" 2>/dev/null
else
    echo "Использование: ./STOP.sh [docker|local] [--clean]"
    echo "  docker (по умолчанию) — остановка Docker Compose"
    echo "  local                 — остановка локальных процессов"
    echo "  --clean               — удалить volumes (только для docker)"
    exit 1
fi

echo ""
echo -e "${GREEN}✅ Medical AI остановлен${NC}"
