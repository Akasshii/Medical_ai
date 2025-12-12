package repository

import (
	"database/sql"
	"errors"
	"medical-ai-backend/internal/domain"
)

type MedicalImageRepository struct {
	db *sql.DB
}

func NewMedicalImageRepository(db *sql.DB) domain.MedicalImageRepository {
	return &MedicalImageRepository{db: db}
}

func (r *MedicalImageRepository) Create(image *domain.MedicalImage) error {
	query := `
		INSERT INTO medical_images (
			id, patient_id, file_name, file_path, file_size, mime_type,
			image_type, description, uploaded_by, created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
	`
	_, err := r.db.Exec(
		query,
		image.ID,
		image.PatientID,
		image.FileName,
		image.FilePath,
		image.FileSize,
		image.MimeType,
		image.ImageType,
		image.Description,
		image.UploadedBy,
		image.CreatedAt,
		image.UpdatedAt,
	)
	return err
}

func (r *MedicalImageRepository) GetByID(id string) (*domain.MedicalImage, error) {
	query := `
		SELECT id, patient_id, file_name, file_path, file_size, mime_type,
			   image_type, description, uploaded_by, created_at, updated_at
		FROM medical_images
		WHERE id = $1
	`
	image := &domain.MedicalImage{}
	err := r.db.QueryRow(query, id).Scan(
		&image.ID,
		&image.PatientID,
		&image.FileName,
		&image.FilePath,
		&image.FileSize,
		&image.MimeType,
		&image.ImageType,
		&image.Description,
		&image.UploadedBy,
		&image.CreatedAt,
		&image.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, errors.New("medical image not found")
	}
	if err != nil {
		return nil, err
	}
	return image, nil
}

func (r *MedicalImageRepository) GetByPatientID(patientID string) ([]domain.MedicalImage, error) {
	query := `
		SELECT id, patient_id, file_name, file_path, file_size, mime_type,
			   image_type, description, uploaded_by, created_at, updated_at
		FROM medical_images
		WHERE patient_id = $1
		ORDER BY created_at DESC
	`
	rows, err := r.db.Query(query, patientID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var images []domain.MedicalImage
	for rows.Next() {
		var image domain.MedicalImage
		err := rows.Scan(
			&image.ID,
			&image.PatientID,
			&image.FileName,
			&image.FilePath,
			&image.FileSize,
			&image.MimeType,
			&image.ImageType,
			&image.Description,
			&image.UploadedBy,
			&image.CreatedAt,
			&image.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		images = append(images, image)
	}

	return images, nil
}

func (r *MedicalImageRepository) Delete(id string) error {
	query := `DELETE FROM medical_images WHERE id = $1`
	result, err := r.db.Exec(query, id)
	if err != nil {
		return err
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rowsAffected == 0 {
		return errors.New("medical image not found")
	}

	return nil
}
