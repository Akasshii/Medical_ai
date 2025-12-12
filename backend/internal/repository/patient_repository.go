package repository

import (
	"database/sql"
	"errors"
	"medical-ai-backend/internal/domain"
)

type PatientRepository struct {
	db *sql.DB
}

func NewPatientRepository(db *sql.DB) *PatientRepository {
	return &PatientRepository{db: db}
}

func (r *PatientRepository) Create(patient *domain.Patient) error {
	query := `
		INSERT INTO patients (
			id, full_name, date_of_birth, gender, medical_record_number,
			phone, email, address, last_visit, status, photo_url, created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
	`
	_, err := r.db.Exec(
		query,
		patient.ID,
		patient.FullName,
		patient.DateOfBirth,
		patient.Gender,
		patient.MedicalRecordNumber,
		patient.Phone,
		patient.Email,
		patient.Address,
		patient.LastVisit,
		patient.Status,
		patient.PhotoURL,
		patient.CreatedAt,
		patient.UpdatedAt,
	)
	return err
}

func (r *PatientRepository) GetByID(id string) (*domain.Patient, error) {
	query := `
		SELECT id, full_name, date_of_birth, gender, medical_record_number,
			   phone, email, address, last_visit, status, photo_url, created_at, updated_at
		FROM patients
		WHERE id = $1
	`
	patient := &domain.Patient{}
	err := r.db.QueryRow(query, id).Scan(
		&patient.ID,
		&patient.FullName,
		&patient.DateOfBirth,
		&patient.Gender,
		&patient.MedicalRecordNumber,
		&patient.Phone,
		&patient.Email,
		&patient.Address,
		&patient.LastVisit,
		&patient.Status,
		&patient.PhotoURL,
		&patient.CreatedAt,
		&patient.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, errors.New("patient not found")
	}
	if err != nil {
		return nil, err
	}
	return patient, nil
}

func (r *PatientRepository) GetAll() ([]domain.Patient, error) {
	query := `
		SELECT id, full_name, date_of_birth, gender, medical_record_number,
			   phone, email, address, last_visit, status, photo_url, created_at, updated_at
		FROM patients
		ORDER BY created_at DESC
	`
	rows, err := r.db.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var patients []domain.Patient
	for rows.Next() {
		var patient domain.Patient
		err := rows.Scan(
			&patient.ID,
			&patient.FullName,
			&patient.DateOfBirth,
			&patient.Gender,
			&patient.MedicalRecordNumber,
			&patient.Phone,
			&patient.Email,
			&patient.Address,
			&patient.LastVisit,
			&patient.Status,
			&patient.PhotoURL,
			&patient.CreatedAt,
			&patient.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		patients = append(patients, patient)
	}

	return patients, nil
}

func (r *PatientRepository) Update(patient *domain.Patient) error {
	query := `
		UPDATE patients
		SET full_name = $1, date_of_birth = $2, gender = $3, medical_record_number = $4,
			phone = $5, email = $6, address = $7, last_visit = $8, status = $9,
			photo_url = $10, updated_at = $11
		WHERE id = $12
	`
	result, err := r.db.Exec(
		query,
		patient.FullName,
		patient.DateOfBirth,
		patient.Gender,
		patient.MedicalRecordNumber,
		patient.Phone,
		patient.Email,
		patient.Address,
		patient.LastVisit,
		patient.Status,
		patient.PhotoURL,
		patient.UpdatedAt,
		patient.ID,
	)
	if err != nil {
		return err
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rowsAffected == 0 {
		return errors.New("patient not found")
	}

	return nil
}

func (r *PatientRepository) Delete(id string) error {
	query := `DELETE FROM patients WHERE id = $1`
	result, err := r.db.Exec(query, id)
	if err != nil {
		return err
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rowsAffected == 0 {
		return errors.New("patient not found")
	}

	return nil
}
