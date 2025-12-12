package domain

import (
	"time"
)

type Patient struct {
	ID                  string     `json:"id"`
	FullName            string     `json:"fullName"`
	DateOfBirth         time.Time  `json:"dateOfBirth"`
	Gender              string     `json:"gender"`
	MedicalRecordNumber string     `json:"medicalRecordNumber"`
	Phone               *string    `json:"phone,omitempty"`
	Email               *string    `json:"email,omitempty"`
	Address             *string    `json:"address,omitempty"`
	LastVisit           *time.Time `json:"lastVisit,omitempty"`
	Status              string     `json:"status"`
	PhotoURL            *string    `json:"photoUrl,omitempty"`
	CreatedAt           time.Time  `json:"createdAt"`
	UpdatedAt           time.Time  `json:"updatedAt"`
}

type CreatePatientRequest struct {
	FullName            string `json:"fullName" binding:"required"`
	DateOfBirth         string `json:"dateOfBirth" binding:"required"` // Format: "2006-01-02"
	Gender              string `json:"gender" binding:"required"`
	MedicalRecordNumber string `json:"medicalRecordNumber" binding:"required"`
	Phone               string `json:"phone"`
	Email               string `json:"email"`
	Address             string `json:"address"`
	Status              string `json:"status" binding:"required"`
	PhotoURL            string `json:"photoUrl"`
}

type UpdatePatientRequest struct {
	FullName            string `json:"fullName"`
	DateOfBirth         string `json:"dateOfBirth"`
	Gender              string `json:"gender"`
	MedicalRecordNumber string `json:"medicalRecordNumber"`
	Phone               string `json:"phone"`
	Email               string `json:"email"`
	Address             string `json:"address"`
	Status              string `json:"status"`
	PhotoURL            string `json:"photoUrl"`
}
