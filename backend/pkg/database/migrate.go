package database

import (
	"database/sql"
	"embed"
	"log"
)

//go:embed migrations/*.sql
var migrationsFS embed.FS

// RunMigrations выполняет все SQL миграции
func RunMigrations(db *sql.DB) error {
	// Читаем init.sql из встроенных файлов
	migrationSQL, err := migrationsFS.ReadFile("migrations/init.sql")
	if err != nil {
		// Если файл не встроен, пропускаем миграции (для локальной разработки)
		log.Println("Migrations file not found, skipping auto-migration")
		return nil
	}

	log.Println("Running database migrations...")

	_, err = db.Exec(string(migrationSQL))
	if err != nil {
		return err
	}

	log.Println("Database migrations completed successfully")
	return nil
}
