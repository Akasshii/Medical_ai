package usecase

import (
	"fmt"
	"medical-ai-backend/internal/domain"
	"time"

	"github.com/google/uuid"
)

type MedicalImageUseCaseImpl struct {
	imageRepo domain.MedicalImageRepository
}

func NewMedicalImageUseCase(imageRepo domain.MedicalImageRepository) domain.MedicalImageUseCase {
	return &MedicalImageUseCaseImpl{
		imageRepo: imageRepo,
	}
}

func (uc *MedicalImageUseCaseImpl) UploadImage(
	patientID, imageType, description string,
	fileName string,
	fileSize int64,
	mimeType string,
	uploadedBy string,
) (*domain.MedicalImage, error) {
	imageID := uuid.New().String()

	var desc *string
	if description != "" {
		desc = &description
	}

	var uploadBy *string
	if uploadedBy != "" {
		uploadBy = &uploadedBy
	}

	// FilePath будет относительным путем для хранения
	filePath := fmt.Sprintf("/uploads/%s/%s", patientID, fileName)

	image := &domain.MedicalImage{
		ID:          imageID,
		PatientID:   patientID,
		FileName:    fileName,
		FilePath:    filePath,
		FileSize:    fileSize,
		MimeType:    mimeType,
		ImageType:   imageType,
		Description: desc,
		UploadedBy:  uploadBy,
		CreatedAt:   time.Now(),
		UpdatedAt:   time.Now(),
	}

	if err := uc.imageRepo.Create(image); err != nil {
		return nil, err
	}

	return image, nil
}

func (uc *MedicalImageUseCaseImpl) GetImagesByPatientID(patientID string) ([]domain.MedicalImage, error) {
	return uc.imageRepo.GetByPatientID(patientID)
}

func (uc *MedicalImageUseCaseImpl) GetImageByID(id string) (*domain.MedicalImage, error) {
	return uc.imageRepo.GetByID(id)
}

func (uc *MedicalImageUseCaseImpl) DeleteImage(id string) error {
	return uc.imageRepo.Delete(id)
}
