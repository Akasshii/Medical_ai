package domain

// UserRepository определяет интерфейс для работы с пользователями
type UserRepository interface {
	Create(user *User) error
	GetByID(id string) (*User, error)
	GetByEmail(email string) (*User, error)
	EmailExists(email string) (bool, error)
	Update(user *User) error
	Delete(id string) error
}

// PatientRepository определяет интерфейс для работы с пациентами
type PatientRepository interface {
	Create(patient *Patient) error
	GetByID(id string) (*Patient, error)
	GetAll() ([]Patient, error)
	Update(patient *Patient) error
	Delete(id string) error
}

// MedicalImageRepository определяет интерфейс для работы с медицинскими изображениями
type MedicalImageRepository interface {
	Create(image *MedicalImage) error
	GetByID(id string) (*MedicalImage, error)
	GetByPatientID(patientID string) ([]MedicalImage, error)
	Delete(id string) error
}
