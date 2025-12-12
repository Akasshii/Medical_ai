package domain

import "time"

type MedicalImage struct {
	ID          string    `json:"id"`
	PatientID   string    `json:"patientId"`
	FileName    string    `json:"fileName"`
	FilePath    string    `json:"filePath"`
	FileSize    int64     `json:"fileSize"`
	MimeType    string    `json:"mimeType"`
	ImageType   string    `json:"imageType"` // 'xray', 'ct', 'mri', 'ultrasound', 'other'
	Description *string   `json:"description,omitempty"`
	UploadedBy  *string   `json:"uploadedBy,omitempty"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
}

type UploadImageRequest struct {
	PatientID   string `form:"patientId" binding:"required"`
	ImageType   string `form:"imageType" binding:"required"`
	Description string `form:"description"`
}
