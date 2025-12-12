#!/bin/bash

echo "🛑 Остановка Medical AI Application..."

# Цвета
RED='\033[0;31m'
GREEN='\033[0;32m'
NC='\033[0m'

# Останавливаем backend
pkill -f "bin/server"
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Backend остановлен${NC}"
else
    echo -e "${RED}ℹ️  Backend не был запущен${NC}"
fi

# Останавливаем frontend (vite)
pkill -f "vite"
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Frontend остановлен${NC}"
else
    echo -e "${RED}ℹ️  Frontend не был запущен${NC}"
fi

# Останавливаем npm процессы
pkill -f "npm run dev"

echo ""
echo -e "${GREEN}✅ Все процессы остановлены${NC}"
