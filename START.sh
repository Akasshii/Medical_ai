#!/bin/bash

echo "🚀 Запуск Medical AI Application..."
echo ""

# Цвета для вывода
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Функция для проверки порта
check_port() {
    lsof -i :$1 >/dev/null 2>&1
    return $?
}

echo -e "${BLUE}1. Проверка окружения...${NC}"

# Проверка Go
if ! command -v go &> /dev/null; then
    echo -e "${RED}❌ Go не установлен${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Go установлен:$(go version)${NC}"

# Проверка Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js не установлен${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Node.js установлен: $(node -v)${NC}"

# Проверка PostgreSQL
if ! /opt/homebrew/Cellar/postgresql@16/16.11/bin/psql -U slava -d medical_ai -c "SELECT 1" >/dev/null 2>&1; then
    echo -e "${RED}❌ PostgreSQL не доступен или база medical_ai не существует${NC}"
    exit 1
fi
echo -e "${GREEN}✅ PostgreSQL доступен${NC}"

echo ""
echo -e "${BLUE}2. Запуск Backend...${NC}"

# Убиваем старый процесс если есть
pkill -f "bin/server" 2>/dev/null

cd backend

# Компилируем backend
if ! go build -o bin/server ./cmd/api/main.go; then
    echo -e "${RED}❌ Ошибка компиляции backend${NC}"
    exit 1
fi

# Запускаем backend в фоне
./bin/server > ../backend.log 2>&1 &
BACKEND_PID=$!

echo -e "${GREEN}✅ Backend запущен (PID: $BACKEND_PID)${NC}"
echo "   Логи: tail -f backend.log"

# Ждем запуска backend
sleep 3

# Проверяем что backend запустился
if ! curl -s http://localhost:8080/health >/dev/null 2>&1; then
    echo -e "${RED}❌ Backend не запустился. Проверьте логи: tail backend.log${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Backend работает на http://localhost:8080${NC}"

cd ..

echo ""
echo -e "${BLUE}3. Запуск Frontend...${NC}"

cd frontend

# Проверяем node_modules
if [ ! -d "node_modules" ]; then
    echo "📦 Установка зависимостей..."
    npm install
fi

# Запускаем frontend в фоне
npm run dev > ../frontend.log 2>&1 &
FRONTEND_PID=$!

echo -e "${GREEN}✅ Frontend запущен (PID: $FRONTEND_PID)${NC}"
echo "   Логи: tail -f frontend.log"

cd ..

# Ждем запуска frontend
echo ""
echo "⏳ Ожидание запуска frontend (это может занять 10-15 секунд)..."
sleep 10

echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}🎉 Приложение запущено!${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "${BLUE}📱 Frontend:${NC} http://localhost:3000"
echo -e "${BLUE}🔧 Backend:${NC}  http://localhost:8080"
echo -e "${BLUE}💉 Health:${NC}   http://localhost:8080/health"
echo ""
echo -e "${BLUE}👤 Тестовый пользователь:${NC}"
echo "   Email:    doctor@test.com"
echo "   Password: password123"
echo ""
echo -e "${BLUE}📋 Управление:${NC}"
echo "   Остановить всё: ./STOP.sh"
echo "   Логи backend:   tail -f backend.log"
echo "   Логи frontend:  tail -f frontend.log"
echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo "Откройте браузер и перейдите на http://localhost:3000"
echo ""
