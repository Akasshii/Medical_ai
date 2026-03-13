#!/bin/bash

echo "=== Medical AI — Создание базы данных ==="
echo ""

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

DB_NAME="medical_ai"
MIGRATIONS_DIR="backend/pkg/database/migrations"

OS="unknown"
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    OS="linux"
elif [[ "$OSTYPE" == "darwin"* ]]; then
    OS="mac"
fi

MODE=${1:-fresh}

# ===========================================================
# Функции для разных ОС
# ===========================================================
run_psql() {
    if [ "$OS" = "linux" ]; then
        sudo -u postgres psql "$@"
    elif [ "$OS" = "mac" ]; then
        psql "$@"
    fi
}

run_psql_cmd() {
    if [ "$OS" = "linux" ]; then
        sudo -u postgres psql -c "$1" 2>/dev/null
    elif [ "$OS" = "mac" ]; then
        psql -c "$1" postgres 2>/dev/null
    fi
}

check_db_exists() {
    if [ "$OS" = "linux" ]; then
        sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" 2>/dev/null
    elif [ "$OS" = "mac" ]; then
        psql -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" postgres 2>/dev/null
    fi
}

# ===========================================================
# Проверка PostgreSQL
# ===========================================================
if ! command -v psql &> /dev/null; then
    echo -e "${RED}PostgreSQL не установлен. Запусти ./INSTALL.sh local${NC}"
    exit 1
fi

if ! pg_isready &> /dev/null; then
    echo -e "${RED}PostgreSQL не запущен.${NC}"
    if [ "$OS" = "linux" ]; then
        echo "  sudo systemctl start postgresql"
    elif [ "$OS" = "mac" ]; then
        echo "  brew services start postgresql@16"
    fi
    exit 1
fi

echo -e "${GREEN}PostgreSQL запущен${NC}"
echo ""

# ===========================================================
# Режимы
# ===========================================================
case "$MODE" in

    fresh)
        echo -e "${YELLOW}Режим: fresh — пересоздание БД с нуля${NC}"
        echo ""

        DB_EXISTS=$(check_db_exists)
        if [ "$DB_EXISTS" = "1" ]; then
            echo -e "${YELLOW}База $DB_NAME существует, удаляю...${NC}"
            run_psql_cmd "DROP DATABASE $DB_NAME;"
        fi

        echo "Создаю базу $DB_NAME..."
        run_psql_cmd "CREATE DATABASE $DB_NAME;"

        if [ "$OS" = "linux" ]; then
            run_psql_cmd "ALTER USER postgres PASSWORD 'postgres';"
        fi

        echo "Применяю миграции..."
        run_psql -d $DB_NAME -f $MIGRATIONS_DIR/init.sql

        echo "Загружаю демо-данные..."
        run_psql -d $DB_NAME -f $MIGRATIONS_DIR/seed.sql

        echo ""
        echo -e "${GREEN}Готово! БД создана с демо-данными.${NC}"
        ;;

    seed)
        echo -e "${YELLOW}Режим: seed — только демо-данные (без пересоздания БД)${NC}"
        echo ""

        DB_EXISTS=$(check_db_exists)
        if [ "$DB_EXISTS" != "1" ]; then
            echo -e "${RED}База $DB_NAME не существует. Используй: ./CREATE_DB.sh fresh${NC}"
            exit 1
        fi

        echo "Загружаю демо-данные (старые данные будут удалены)..."
        run_psql -d $DB_NAME -f $MIGRATIONS_DIR/seed.sql

        echo ""
        echo -e "${GREEN}Готово! Демо-данные загружены.${NC}"
        ;;

    reset)
        echo -e "${YELLOW}Режим: reset — очистка всех данных (без демо)${NC}"
        echo ""

        DB_EXISTS=$(check_db_exists)
        if [ "$DB_EXISTS" != "1" ]; then
            echo -e "${RED}База $DB_NAME не существует. Используй: ./CREATE_DB.sh fresh${NC}"
            exit 1
        fi

        echo "Удаляю базу и создаю заново..."
        run_psql_cmd "DROP DATABASE $DB_NAME;"
        run_psql_cmd "CREATE DATABASE $DB_NAME;"

        if [ "$OS" = "linux" ]; then
            run_psql_cmd "ALTER USER postgres PASSWORD 'postgres';"
        fi

        echo "Применяю миграции..."
        run_psql -d $DB_NAME -f $MIGRATIONS_DIR/init.sql

        echo ""
        echo -e "${GREEN}Готово! Чистая БД без данных.${NC}"
        ;;

    *)
        echo "Использование:"
        echo "  ./CREATE_DB.sh fresh   — пересоздать БД + миграции + демо-данные (по умолчанию)"
        echo "  ./CREATE_DB.sh seed    — только залить демо-данные (без пересоздания)"
        echo "  ./CREATE_DB.sh reset   — пересоздать БД + миграции (без демо)"
        ;;
esac

echo ""
echo "Логин: doctor@test.com / password123"
