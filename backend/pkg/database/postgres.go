package database

import (
	"database/sql"
	"fmt"
	"os"

	_ "github.com/lib/pq"
)

type Config struct {
	Host     string
	Port     string
	User     string
	Password string
	DBName   string
	SSLMode  string
}

// NewPostgresDB создает подключение к PostgreSQL
// Если установлена переменная DATABASE_URL (Render, Railway, etc.), использует её
// Иначе собирает DSN из отдельных параметров
func NewPostgresDB(cfg Config) (*sql.DB, error) {
	var dsn string

	// Проверяем наличие DATABASE_URL (для Render/Railway/Heroku)
	if databaseURL := os.Getenv("DATABASE_URL"); databaseURL != "" {
		dsn = databaseURL
	} else {
		// Собираем DSN из отдельных параметров
		if cfg.Password == "" {
			dsn = fmt.Sprintf(
				"host=%s port=%s user=%s dbname=%s sslmode=%s",
				cfg.Host, cfg.Port, cfg.User, cfg.DBName, cfg.SSLMode,
			)
		} else {
			dsn = fmt.Sprintf(
				"host=%s port=%s user=%s password=%s dbname=%s sslmode=%s",
				cfg.Host, cfg.Port, cfg.User, cfg.Password, cfg.DBName, cfg.SSLMode,
			)
		}
	}

	db, err := sql.Open("postgres", dsn)
	if err != nil {
		return nil, fmt.Errorf("failed to open database: %w", err)
	}

	if err := db.Ping(); err != nil {
		return nil, fmt.Errorf("failed to ping database: %w", err)
	}

	return db, nil
}
