package domain

import "time"

// AnalysisResult — результат AI-анализа медицинского изображения
type AnalysisResult struct {
	ID                    string                   `json:"id"`
	ImageID               string                   `json:"imageId"`
	PatientID             string                   `json:"patientId"`
	PatientName           string                   `json:"patientName"`
	ImageType             string                   `json:"imageType"`
	OverallClassification string                   `json:"overallClassification"`
	HeatmapPath           *string                  `json:"heatmapPath,omitempty"`
	ProcessingTimeMs      int                      `json:"processingTimeMs"`
	Status                string                   `json:"status"`
	ErrorMessage          *string                  `json:"errorMessage,omitempty"`
	CreatedAt             time.Time                `json:"createdAt"`
	Findings              []AnalysisFinding        `json:"findings"`
	Classifications       []AnalysisClassification `json:"classifications"`
}

// AnalysisFinding — обнаруженная патология
type AnalysisFinding struct {
	ID          string  `json:"id"`
	AnalysisID  string  `json:"analysisId"`
	Type        string  `json:"type"`
	TypeRu      string  `json:"typeRu"`
	Severity    string  `json:"severity"`
	Confidence  float64 `json:"confidence"`
	Description string  `json:"description"`
}

// AnalysisClassification — confidence score по каждому классу патологий
type AnalysisClassification struct {
	ID          string  `json:"id"`
	AnalysisID  string  `json:"analysisId"`
	ClassName   string  `json:"className"`
	ClassNameRu string  `json:"classNameRu"`
	Confidence  float64 `json:"confidence"`
	Threshold   float64 `json:"threshold"`
	IsPositive  bool    `json:"isPositive"`
}

// DashboardStats — статистика для Dashboard
type DashboardStats struct {
	TotalAnalyses    int     `json:"totalAnalyses"`
	NormalCount      int     `json:"normalCount"`
	PathologyCount   int     `json:"pathologyCount"`
	AvgProcessingMs  float64 `json:"avgProcessingMs"`
	TodayCount       int     `json:"todayCount"`
	TotalPatients    int     `json:"totalPatients"`
}

// AnalyzeRequest — запрос на запуск AI-анализа
type AnalyzeRequest struct {
	ImageID   string `json:"image_id" binding:"required"`
	PatientID string `json:"patient_id" binding:"required"`
}

// MLServiceResponse — ответ от ML-сервиса
type MLServiceResponse struct {
	ImageID               string                    `json:"image_id"`
	ImageType             string                    `json:"image_type"`
	TypeConfidence        float64                   `json:"type_confidence"`
	Classifications       []MLClassification        `json:"classifications"`
	OverallClassification string                    `json:"overall_classification"`
	HeatmapBase64         *string                   `json:"heatmap_base64"`
	BoneResult            *MLBoneResult             `json:"bone_result"`
	Findings              []MLFinding               `json:"findings"`
	ProcessingTimeMs      int                       `json:"processing_time_ms"`
}

// MLClassification — один класс из ответа ML (chest pathology)
type MLClassification struct {
	Label      string  `json:"label"`
	LabelRu    string  `json:"labelRu"`
	Confidence float64 `json:"confidence"`
	Threshold  float64 `json:"threshold"`
	Detected   bool    `json:"detected"`
}

// MLBoneResult — результат bone-модели
type MLBoneResult struct {
	BodyPart           string  `json:"body_part"`
	BodyPartRu         string  `json:"body_part_ru"`
	BodyPartConfidence float64 `json:"body_part_confidence"`
	PathologyConfidence float64 `json:"pathology_confidence"`
	IsAbnormal         bool    `json:"is_abnormal"`
}

// MLFinding — finding из ответа ML
type MLFinding struct {
	Type        string  `json:"type"`
	TypeRu      string  `json:"typeRu"`
	Confidence  float64 `json:"confidence"`
	Severity    string  `json:"severity"`
	Description string  `json:"description"`
}
