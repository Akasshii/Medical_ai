#!/bin/bash

echo "=== Medical AI — Установка зависимостей ==="
echo ""

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

MODE=${1:-docker}

OS="unknown"
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    OS="linux"
elif [[ "$OSTYPE" == "darwin"* ]]; then
    OS="mac"
fi

echo -e "Система: ${GREEN}$OS${NC}"
echo -e "Режим:   ${BLUE}$MODE${NC}"
echo ""

# ===========================================================
# Общее: веса моделей (нужны для обоих режимов)
# ===========================================================
check_weights() {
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
        echo "Скопируй их с основного ноутбука:"
        echo ""
        echo "  scp -r user@mac-ip:~/WebProjects/Medical_ai/ml-service/model_weights/ $WEIGHTS_DIR/"
        echo ""
        echo "  Нужные файлы (170MB):"
        echo "    type_classifier.pth    (90MB)"
        echo "    chest_pathology.pth    (27MB)"
        echo "    bone_pathology.pth     (53MB)"
        echo "    optimal_thresholds.json"
        echo "    bone_config.json"
        exit 1
    fi
    echo ""
}

# ===========================================================
# Общее: .env
# ===========================================================
check_env() {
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
    echo ""
}

# ===========================================================
# DOCKER MODE
# ===========================================================
install_docker_mode() {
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
            echo -e "${RED}На macOS установи Docker Desktop: https://www.docker.com/products/docker-desktop/${NC}"
            exit 1
        fi
    fi
    echo ""

    echo "--- Docker Compose ---"
    if docker compose version &> /dev/null; then
        echo -e "${GREEN}Docker Compose установлен:${NC} $(docker compose version)"
    else
        echo -e "${RED}Docker Compose не найден. Он входит в docker-compose-plugin.${NC}"
        exit 1
    fi
    echo ""
}

# ===========================================================
# LOCAL MODE
# ===========================================================
install_local_mode() {

    # --- Go ---
    echo "--- Go ---"
    if command -v go &> /dev/null; then
        echo -e "${GREEN}Go установлен:${NC} $(go version)"
    else
        echo -e "${YELLOW}Go не найден. Устанавливаю...${NC}"
        if [ "$OS" = "linux" ]; then
            GO_VERSION="1.23.6"
            wget -q "https://go.dev/dl/go${GO_VERSION}.linux-amd64.tar.gz" -O /tmp/go.tar.gz
            sudo rm -rf /usr/local/go
            sudo tar -C /usr/local -xzf /tmp/go.tar.gz
            rm /tmp/go.tar.gz

            if ! grep -q '/usr/local/go/bin' ~/.bashrc; then
                echo 'export PATH=$PATH:/usr/local/go/bin' >> ~/.bashrc
            fi
            export PATH=$PATH:/usr/local/go/bin
            echo -e "${GREEN}Go установлен:${NC} $(go version)"
        elif [ "$OS" = "mac" ]; then
            brew install go
        fi
    fi
    echo ""

    # --- Node.js ---
    echo "--- Node.js ---"
    if command -v node &> /dev/null; then
        echo -e "${GREEN}Node.js установлен:${NC} $(node --version)"
    else
        echo -e "${YELLOW}Node.js не найден. Устанавливаю...${NC}"
        if [ "$OS" = "linux" ]; then
            curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
            sudo apt install -y nodejs
            echo -e "${GREEN}Node.js установлен:${NC} $(node --version)"
        elif [ "$OS" = "mac" ]; then
            brew install node
        fi
    fi
    echo ""

    # --- Python ---
    echo "--- Python ---"
    if command -v python3 &> /dev/null; then
        echo -e "${GREEN}Python установлен:${NC} $(python3 --version)"
    else
        echo -e "${YELLOW}Python не найден. Устанавливаю...${NC}"
        if [ "$OS" = "linux" ]; then
            sudo apt install -y python3 python3-pip python3-venv
            echo -e "${GREEN}Python установлен:${NC} $(python3 --version)"
        elif [ "$OS" = "mac" ]; then
            brew install python3
        fi
    fi
    echo ""

    # --- PostgreSQL ---
    echo "--- PostgreSQL ---"
    if command -v psql &> /dev/null; then
        echo -e "${GREEN}PostgreSQL установлен:${NC} $(psql --version)"
    else
        echo -e "${YELLOW}PostgreSQL не найден. Устанавливаю...${NC}"
        if [ "$OS" = "linux" ]; then
            sudo apt install -y postgresql postgresql-contrib
            sudo systemctl start postgresql
            sudo systemctl enable postgresql
            echo -e "${GREEN}PostgreSQL установлен и запущен${NC}"
        elif [ "$OS" = "mac" ]; then
            brew install postgresql@16
            brew services start postgresql@16
        fi
    fi
    echo ""

    # --- Создание БД ---
    echo "--- База данных ---"
    if [ "$OS" = "linux" ]; then
        DB_EXISTS=$(sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='medical_ai'" 2>/dev/null)
        if [ "$DB_EXISTS" = "1" ]; then
            echo -e "${GREEN}База medical_ai существует${NC}"
        else
            echo -e "${YELLOW}Создаю базу medical_ai...${NC}"
            sudo -u postgres psql -c "CREATE DATABASE medical_ai;"
            sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'postgres';"
            sudo -u postgres psql -d medical_ai -f backend/pkg/database/migrations/init.sql
            echo -e "${GREEN}База создана, таблицы применены${NC}"
        fi
    elif [ "$OS" = "mac" ]; then
        DB_EXISTS=$(psql -tAc "SELECT 1 FROM pg_database WHERE datname='medical_ai'" postgres 2>/dev/null)
        if [ "$DB_EXISTS" = "1" ]; then
            echo -e "${GREEN}База medical_ai существует${NC}"
        else
            echo -e "${YELLOW}Создаю базу medical_ai...${NC}"
            createdb medical_ai
            psql -d medical_ai -f backend/pkg/database/migrations/init.sql
            echo -e "${GREEN}База создана, таблицы применены${NC}"
        fi
    fi
    echo ""

    # --- Python venv для ml-service ---
    echo "--- ML Service (Python venv) ---"
    if [ -d "ml-service/venv" ]; then
        echo -e "${GREEN}venv уже существует${NC}"
    else
        echo -e "${YELLOW}Создаю venv и устанавливаю зависимости...${NC}"
        python3 -m venv ml-service/venv
        ml-service/venv/bin/pip install --upgrade pip
        ml-service/venv/bin/pip install -r ml-service/requirements.txt
        echo -e "${GREEN}venv создан, зависимости установлены${NC}"
    fi
    echo ""

    # --- Go модули ---
    echo "--- Backend (Go modules) ---"
    cd backend && go mod download && cd ..
    echo -e "${GREEN}Go модули загружены${NC}"
    echo ""

    # --- Frontend npm ---
    echo "--- Frontend (npm) ---"
    cd frontend && npm install && cd ..
    echo -e "${GREEN}npm зависимости установлены${NC}"
    echo ""
}

# ===========================================================
# MAIN
# ===========================================================

if [ "$MODE" = "docker" ]; then
    install_docker_mode
    check_weights
    check_env

    echo "========================================="
    echo -e "${GREEN}Всё готово! Запускай:${NC}"
    echo ""
    echo "  ./START.sh docker"
    echo ""
    echo "========================================="

elif [ "$MODE" = "local" ]; then
    install_local_mode
    check_weights
    check_env

    echo "========================================="
    echo -e "${GREEN}Всё готово! Запускай:${NC}"
    echo ""
    echo "  ./START.sh local"
    echo ""
    echo "========================================="

else
    echo "Использование:"
    echo "  ./INSTALL.sh docker   — установка для Docker-режима (только Docker)"
    echo "  ./INSTALL.sh local    — установка для локального режима (Go, Node, Python, PostgreSQL)"
    echo ""
    echo "По умолчанию: docker"
fi
