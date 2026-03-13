#!/bin/bash

echo "=== Medical AI — Установка зависимостей ==="
echo ""

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

OS="unknown"
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    OS="linux"
elif [[ "$OSTYPE" == "darwin"* ]]; then
    OS="mac"
fi

echo -e "Система: ${GREEN}$OS${NC}"
echo ""

# --- Docker ---
echo "--- Docker ---"
if command -v docker &> /dev/null; then
    echo -e "${GREEN}Docker установлен:${NC} $(docker --version)"
else
    echo -e "${YELLOW}Docker не найден. Устанавливаю...${NC}"

    if [ "$OS" = "linux" ]; then
        sudo apt update
        sudo apt install -y ca-certificates curl gnupg

        sudo install -m 0755 -d /etc/apt/keyrings
        curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
        sudo chmod a+r /etc/apt/keyrings/docker.gpg

        echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

        sudo apt update
        sudo apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

        sudo usermod -aG docker $USER
        echo -e "${YELLOW}ВАЖНО: перезайди в терминал или выполни 'newgrp docker' чтобы Docker работал без sudo${NC}"
    elif [ "$OS" = "mac" ]; then
        echo -e "${RED}На macOS установи Docker Desktop вручную: https://www.docker.com/products/docker-desktop/${NC}"
        exit 1
    fi
fi

# Проверка Docker Compose
echo ""
echo "--- Docker Compose ---"
if docker compose version &> /dev/null; then
    echo -e "${GREEN}Docker Compose установлен:${NC} $(docker compose version)"
else
    echo -e "${RED}Docker Compose не найден. Он входит в docker-compose-plugin, проверь установку Docker.${NC}"
    exit 1
fi

# --- Веса моделей ---
echo ""
echo "--- Веса моделей ---"
WEIGHTS_DIR="ml-service/model_weights"
MISSING=0

for f in type_classifier.pth chest_pathology.pth bone_pathology.pth optimal_thresholds.json bone_config.json; do
    if [ -f "$WEIGHTS_DIR/$f" ]; then
        SIZE=$(du -h "$WEIGHTS_DIR/$f" | cut -f1)
        echo -e "  ${GREEN}$f${NC} ($SIZE)"
    else
        echo -e "  ${RED}$f — ОТСУТСТВУЕТ${NC}"
        MISSING=1
    fi
done

if [ "$MISSING" = "1" ]; then
    echo ""
    echo -e "${RED}Не все веса моделей на месте!${NC}"
    echo ""
    echo "Скопируй их с основного ноутбука одним из способов:"
    echo ""
    echo "  Вариант 1 — scp (по сети):"
    echo "    scp -r user@mac-ip:~/WebProjects/Medical_ai/ml-service/model_weights/ $WEIGHTS_DIR/"
    echo ""
    echo "  Вариант 2 — флешка:"
    echo "    cp /media/usb/model_weights/* $WEIGHTS_DIR/"
    echo ""
    echo "  Нужные файлы (170MB):"
    echo "    type_classifier.pth    (90MB)"
    echo "    chest_pathology.pth    (27MB)"
    echo "    bone_pathology.pth     (53MB)"
    echo "    optimal_thresholds.json"
    echo "    bone_config.json"
    exit 1
fi

# --- .env ---
echo ""
echo "--- Конфигурация ---"
if [ -f ".env" ]; then
    echo -e "${GREEN}.env файл существует${NC}"
else
    if [ -f ".env.example" ]; then
        cp .env.example .env
        echo -e "${YELLOW}.env создан из .env.example${NC}"
    else
        echo -e "${GREEN}.env не требуется (defaults в docker-compose.yml)${NC}"
    fi
fi

# --- Итог ---
echo ""
echo "========================================="
echo -e "${GREEN}Всё готово! Запускай:${NC}"
echo ""
echo "  ./START.sh docker"
echo ""
echo "========================================="
