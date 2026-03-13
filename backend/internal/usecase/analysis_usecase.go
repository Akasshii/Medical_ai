package usecase

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"medical-ai-backend/internal/domain"
	"mime"
	"mime/multipart"
	"net/http"
	"net/textproto"
	"os"
	"path/filepath"
	"time"

	"github.com/google/uuid"
)

type AnalysisUseCaseImpl struct {
	resultRepo         domain.AnalysisResultRepository
	findingRepo        domain.AnalysisFindingRepository
	classificationRepo domain.AnalysisClassificationRepository
	imageRepo          domain.MedicalImageRepository
	mlServiceURL       string
	httpClient         *http.Client
	uploadDir          string
}

func NewAnalysisUseCase(
	resultRepo domain.AnalysisResultRepository,
	findingRepo domain.AnalysisFindingRepository,
	classificationRepo domain.AnalysisClassificationRepository,
	imageRepo domain.MedicalImageRepository,
	mlServiceURL string,
	mlTimeoutSeconds int,
) domain.AnalysisUseCase {
	return &AnalysisUseCaseImpl{
		resultRepo:         resultRepo,
		findingRepo:        findingRepo,
		classificationRepo: classificationRepo,
		imageRepo:          imageRepo,
		mlServiceURL:       mlServiceURL,
		httpClient: &http.Client{
			Timeout: time.Duration(mlTimeoutSeconds) * time.Second,
		},
		uploadDir: "./uploads",
	}
}

func (uc *AnalysisUseCaseImpl) Analyze(imageID, patientID string) (*domain.AnalysisResult, error) {
	analysisID := uuid.New().String()

	// Создаем запись со статусом "processing"
	result := &domain.AnalysisResult{
		ID:        analysisID,
		ImageID:   imageID,
		PatientID: patientID,
		Status:    "processing",
		CreatedAt: time.Now(),
	}

	if err := uc.resultRepo.Create(result); err != nil {
		return nil, fmt.Errorf("failed to create analysis record: %w", err)
	}

	// Получаем информацию об изображении
	image, err := uc.imageRepo.GetByID(imageID)
	if err != nil {
		uc.markFailed(result, "image not found: %s", err.Error())
		return nil, fmt.Errorf("image not found: %w", err)
	}

	// Читаем файл изображения
	imagePath := filepath.Join(uc.uploadDir, image.PatientID, image.FileName)
	imageData, err := os.ReadFile(imagePath)
	if err != nil {
		uc.markFailed(result, "failed to read image file: %s", err.Error())
		return nil, fmt.Errorf("failed to read image file: %w", err)
	}

	// Отправляем в ML-сервис
	mlResponse, err := uc.callMLService(imageData, imageID, image.FileName)
	if err != nil {
		uc.markFailed(result, "ML service error: %s", err.Error())
		return nil, fmt.Errorf("ML service error: %w", err)
	}

	// Сохраняем heatmap если есть
	var heatmapPath *string
	if mlResponse.HeatmapBase64 != nil && *mlResponse.HeatmapBase64 != "" {
		path, err := uc.saveHeatmap(analysisID, *mlResponse.HeatmapBase64)
		if err != nil {
			log.Printf("[Analyze] Warning: failed to save heatmap: %v", err)
		} else {
			heatmapPath = &path
		}
	}

	// Обновляем результат с полными данными от ML
	result.ImageType = mlResponse.ImageType
	result.OverallClassification = mlResponse.OverallClassification
	result.HeatmapPath = heatmapPath
	result.ProcessingTimeMs = mlResponse.ProcessingTimeMs
	result.Status = "completed"

	if err := uc.resultRepo.Update(result); err != nil {
		return nil, fmt.Errorf("failed to update analysis result: %w", err)
	}

	// Сохраняем findings
	if len(mlResponse.Findings) > 0 {
		findings := make([]domain.AnalysisFinding, len(mlResponse.Findings))
		for i, f := range mlResponse.Findings {
			findings[i] = domain.AnalysisFinding{
				ID:          uuid.New().String(),
				AnalysisID:  analysisID,
				Type:        f.Type,
				TypeRu:      f.TypeRu,
				Severity:    f.Severity,
				Confidence:  f.Confidence,
				Description: f.Description,
			}
		}
		if err := uc.findingRepo.CreateBatch(findings); err != nil {
			log.Printf("[Analyze] Warning: failed to save findings: %v", err)
		}
		result.Findings = findings
	}

	// Сохраняем classifications
	if len(mlResponse.Classifications) > 0 {
		classifications := make([]domain.AnalysisClassification, len(mlResponse.Classifications))
		for i, c := range mlResponse.Classifications {
			classifications[i] = domain.AnalysisClassification{
				ID:          uuid.New().String(),
				AnalysisID:  analysisID,
				ClassName:   c.Label,
				ClassNameRu: c.LabelRu,
				Confidence:  c.Confidence,
				Threshold:   c.Threshold,
				IsPositive:  c.Detected,
			}
		}
		if err := uc.classificationRepo.CreateBatch(classifications); err != nil {
			log.Printf("[Analyze] Warning: failed to save classifications: %v", err)
		}
		result.Classifications = classifications
	}

	log.Printf("[Analyze] Analysis completed: ID=%s, type=%s, classification=%s, time=%dms",
		analysisID, result.ImageType, result.OverallClassification, result.ProcessingTimeMs)

	return result, nil
}

// markFailed обновляет статус анализа на "failed" с сообщением об ошибке
func (uc *AnalysisUseCaseImpl) markFailed(result *domain.AnalysisResult, format string, args ...interface{}) {
	errMsg := fmt.Sprintf(format, args...)
	result.Status = "failed"
	result.ErrorMessage = &errMsg
	if err := uc.resultRepo.Update(result); err != nil {
		log.Printf("[Analyze] Warning: failed to mark analysis as failed: %v", err)
	}
}

func (uc *AnalysisUseCaseImpl) callMLService(imageData []byte, imageID, fileName string) (*domain.MLServiceResponse, error) {
	// Формируем multipart request
	var buf bytes.Buffer
	writer := multipart.NewWriter(&buf)

	// Добавляем image_id
	if err := writer.WriteField("image_id", imageID); err != nil {
		return nil, fmt.Errorf("failed to write image_id field: %w", err)
	}

	// Добавляем файл с правильным Content-Type (ML-сервис проверяет image/*)
	mimeType := mime.TypeByExtension(filepath.Ext(fileName))
	if mimeType == "" {
		mimeType = "image/jpeg"
	}
	h := make(textproto.MIMEHeader)
	h.Set("Content-Disposition", fmt.Sprintf(`form-data; name="image"; filename="%s"`, fileName))
	h.Set("Content-Type", mimeType)
	part, err := writer.CreatePart(h)
	if err != nil {
		return nil, fmt.Errorf("failed to create form file: %w", err)
	}
	if _, err := part.Write(imageData); err != nil {
		return nil, fmt.Errorf("failed to write image data: %w", err)
	}

	if err := writer.Close(); err != nil {
		return nil, fmt.Errorf("failed to close multipart writer: %w", err)
	}

	// Отправляем запрос
	url := fmt.Sprintf("%s/analyze", uc.mlServiceURL)
	req, err := http.NewRequest("POST", url, &buf)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}
	req.Header.Set("Content-Type", writer.FormDataContentType())

	log.Printf("[callMLService] Sending request to %s", url)

	resp, err := uc.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("ML service request failed: %w", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read ML response: %w", err)
	}

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("ML service returned status %d: %s", resp.StatusCode, string(body))
	}

	// Парсим JSON ответ
	var mlResponse domain.MLServiceResponse
	if err := json.Unmarshal(body, &mlResponse); err != nil {
		return nil, fmt.Errorf("failed to parse ML response: %w", err)
	}

	return &mlResponse, nil
}

func (uc *AnalysisUseCaseImpl) saveHeatmap(analysisID, base64Data string) (string, error) {
	// Декодируем base64
	data, err := base64.StdEncoding.DecodeString(base64Data)
	if err != nil {
		return "", fmt.Errorf("failed to decode heatmap base64: %w", err)
	}

	// Создаем директорию для heatmaps
	heatmapDir := filepath.Join(uc.uploadDir, "heatmaps")
	if err := os.MkdirAll(heatmapDir, 0755); err != nil {
		return "", fmt.Errorf("failed to create heatmap directory: %w", err)
	}

	// Сохраняем файл
	fileName := fmt.Sprintf("%s.png", analysisID)
	filePath := filepath.Join(heatmapDir, fileName)
	if err := os.WriteFile(filePath, data, 0644); err != nil {
		return "", fmt.Errorf("failed to write heatmap file: %w", err)
	}

	log.Printf("[saveHeatmap] Heatmap saved: %s", filePath)
	return filePath, nil
}

func (uc *AnalysisUseCaseImpl) GetByID(id string) (*domain.AnalysisResult, error) {
	result, err := uc.resultRepo.GetByID(id)
	if err != nil {
		return nil, err
	}
	return uc.enrichResult(result)
}

func (uc *AnalysisUseCaseImpl) GetByImageID(imageID string) (*domain.AnalysisResult, error) {
	result, err := uc.resultRepo.GetByImageID(imageID)
	if err != nil {
		return nil, err
	}
	return uc.enrichResult(result)
}

func (uc *AnalysisUseCaseImpl) GetByPatientID(patientID string) ([]domain.AnalysisResult, error) {
	results, err := uc.resultRepo.GetByPatientID(patientID)
	if err != nil {
		return nil, err
	}
	for i := range results {
		enriched, err := uc.enrichResult(&results[i])
		if err != nil {
			return nil, err
		}
		results[i] = *enriched
	}
	return results, nil
}

func (uc *AnalysisUseCaseImpl) GetAll() ([]domain.AnalysisResult, error) {
	results, err := uc.resultRepo.GetAll()
	if err != nil {
		return nil, err
	}
	for i := range results {
		enriched, err := uc.enrichResult(&results[i])
		if err != nil {
			return nil, err
		}
		results[i] = *enriched
	}
	return results, nil
}

func (uc *AnalysisUseCaseImpl) GetStats() (*domain.DashboardStats, error) {
	return uc.resultRepo.GetStats()
}

func (uc *AnalysisUseCaseImpl) Delete(id string) error {
	// Удаляем связанные данные
	if err := uc.findingRepo.DeleteByAnalysisID(id); err != nil {
		log.Printf("[Delete] Warning: failed to delete findings: %v", err)
	}
	if err := uc.classificationRepo.DeleteByAnalysisID(id); err != nil {
		log.Printf("[Delete] Warning: failed to delete classifications: %v", err)
	}

	// Удаляем heatmap файл если есть
	heatmapPath := filepath.Join(uc.uploadDir, "heatmaps", id+".png")
	if err := os.Remove(heatmapPath); err != nil && !os.IsNotExist(err) {
		log.Printf("[Delete] Warning: failed to delete heatmap file: %v", err)
	}

	// Удаляем запись анализа
	if err := uc.resultRepo.Delete(id); err != nil {
		return fmt.Errorf("failed to delete analysis: %w", err)
	}

	log.Printf("[Delete] Analysis deleted: ID=%s", id)
	return nil
}

// enrichResult подгружает findings и classifications для результата
func (uc *AnalysisUseCaseImpl) enrichResult(result *domain.AnalysisResult) (*domain.AnalysisResult, error) {
	findings, err := uc.findingRepo.GetByAnalysisID(result.ID)
	if err != nil {
		return nil, fmt.Errorf("failed to get findings: %w", err)
	}
	if findings == nil {
		findings = []domain.AnalysisFinding{}
	}
	result.Findings = findings

	classifications, err := uc.classificationRepo.GetByAnalysisID(result.ID)
	if err != nil {
		return nil, fmt.Errorf("failed to get classifications: %w", err)
	}
	if classifications == nil {
		classifications = []domain.AnalysisClassification{}
	}
	result.Classifications = classifications

	return result, nil
}
