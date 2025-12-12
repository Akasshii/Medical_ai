package usecase

import (
	"fmt"
	"medical-ai-backend/internal/domain"
	"medical-ai-backend/internal/repository"
	"time"
)

type PatientUseCase struct {
	patientRepo *repository.PatientRepository
}

func NewPatientUseCase(patientRepo *repository.PatientRepository) *PatientUseCase {
	return &PatientUseCase{
		patientRepo: patientRepo,
	}
}

func (uc *PatientUseCase) CreatePatient(req domain.CreatePatientRequest) (*domain.Patient, error) {
	dob, err := time.Parse("2006-01-02", req.DateOfBirth)
	if err != nil {
		return nil, err
	}

	var phone, email, address, photoURL *string
	if req.Phone != "" {
		phone = &req.Phone
	}
	if req.Email != "" {
		email = &req.Email
	}
	if req.Address != "" {
		address = &req.Address
	}
	if req.PhotoURL != "" {
		photoURL = &req.PhotoURL
	}

	patientID := fmt.Sprintf("%d", time.Now().UnixNano())

	patient := &domain.Patient{
		ID:                  patientID,
		FullName:            req.FullName,
		DateOfBirth:         dob,
		Gender:              req.Gender,
		MedicalRecordNumber: req.MedicalRecordNumber,
		Phone:               phone,
		Email:               email,
		Address:             address,
		Status:              req.Status,
		PhotoURL:            photoURL,
		CreatedAt:           time.Now(),
		UpdatedAt:           time.Now(),
	}

	if err := uc.patientRepo.Create(patient); err != nil {
		return nil, err
	}

	return patient, nil
}

func (uc *PatientUseCase) GetPatient(id string) (*domain.Patient, error) {
	return uc.patientRepo.GetByID(id)
}

func (uc *PatientUseCase) GetAllPatients() ([]domain.Patient, error) {
	return uc.patientRepo.GetAll()
}

func (uc *PatientUseCase) UpdatePatient(id string, req domain.UpdatePatientRequest) (*domain.Patient, error) {
	patient, err := uc.patientRepo.GetByID(id)
	if err != nil {
		return nil, err
	}

	if req.FullName != "" {
		patient.FullName = req.FullName
	}
	if req.DateOfBirth != "" {
		dob, err := time.Parse("2006-01-02", req.DateOfBirth)
		if err != nil {
			return nil, err
		}
		patient.DateOfBirth = dob
	}
	if req.Gender != "" {
		patient.Gender = req.Gender
	}
	if req.MedicalRecordNumber != "" {
		patient.MedicalRecordNumber = req.MedicalRecordNumber
	}
	if req.Phone != "" {
		patient.Phone = &req.Phone
	}
	if req.Email != "" {
		patient.Email = &req.Email
	}
	if req.Address != "" {
		patient.Address = &req.Address
	}
	if req.Status != "" {
		patient.Status = req.Status
	}
	if req.PhotoURL != "" {
		patient.PhotoURL = &req.PhotoURL
	}

	patient.UpdatedAt = time.Now()

	if err := uc.patientRepo.Update(patient); err != nil {
		return nil, err
	}

	return patient, nil
}

func (uc *PatientUseCase) DeletePatient(id string) error {
	return uc.patientRepo.Delete(id)
}
