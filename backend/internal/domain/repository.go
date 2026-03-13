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

// AnalysisResultRepository определяет интерфейс для работы с результатами анализа
type AnalysisResultRepository interface {
	Create(result *AnalysisResult) error
	GetByID(id string) (*AnalysisResult, error)
	GetByImageID(imageID string) (*AnalysisResult, error)
	GetByPatientID(patientID string) ([]AnalysisResult, error)
	GetAll() ([]AnalysisResult, error)
	Update(result *AnalysisResult) error
	Delete(id string) error
	GetStats() (*DashboardStats, error)
}

// AnalysisFindingRepository определяет интерфейс для работы с находками анализа
type AnalysisFindingRepository interface {
	CreateBatch(findings []AnalysisFinding) error
	GetByAnalysisID(analysisID string) ([]AnalysisFinding, error)
	DeleteByAnalysisID(analysisID string) error
}

// AnalysisClassificationRepository определяет интерфейс для работы с классификациями
type AnalysisClassificationRepository interface {
	CreateBatch(classifications []AnalysisClassification) error
	GetByAnalysisID(analysisID string) ([]AnalysisClassification, error)
	DeleteByAnalysisID(analysisID string) error
}
