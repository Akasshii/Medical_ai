package domain

// AuthUseCase определяет интерфейс для бизнес-логики аутентификации
type AuthUseCase interface {
	Register(req RegisterRequest) (*AuthResponse, error)
	Login(req LoginRequest) (*AuthResponse, error)
	GetUserByID(id string) (*User, error)
}

// PatientUseCase определяет интерфейс для бизнес-логики работы с пациентами
type PatientUseCase interface {
	CreatePatient(req CreatePatientRequest) (*Patient, error)
	GetPatient(id string) (*Patient, error)
	GetAllPatients() ([]Patient, error)
	UpdatePatient(id string, req UpdatePatientRequest) (*Patient, error)
	DeletePatient(id string) error
}

// MedicalImageUseCase определяет интерфейс для бизнес-логики работы с медицинскими изображениями
type MedicalImageUseCase interface {
	UploadImage(patientID, imageType, description string, fileName string, fileSize int64, mimeType string, uploadedBy string) (*MedicalImage, error)
	GetImagesByPatientID(patientID string) ([]MedicalImage, error)
	GetImageByID(id string) (*MedicalImage, error)
	DeleteImage(id string) error
}

// AnalysisUseCase определяет интерфейс для бизнес-логики AI-анализа
type AnalysisUseCase interface {
	Analyze(imageID, patientID string) (*AnalysisResult, error)
	GetByID(id string) (*AnalysisResult, error)
	GetByImageID(imageID string) (*AnalysisResult, error)
	GetByPatientID(patientID string) ([]AnalysisResult, error)
	GetAll() ([]AnalysisResult, error)
	GetStats() (*DashboardStats, error)
	Delete(id string) error
}

// AuthResponse содержит данные ответа при аутентификации
type AuthResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}
