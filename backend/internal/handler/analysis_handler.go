package handler

import (
	"log"
	"medical-ai-backend/internal/domain"
	"net/http"
	"os"
	"path/filepath"

	"github.com/gin-gonic/gin"
)

type AnalysisHandler struct {
	analysisUseCase domain.AnalysisUseCase
	heatmapDir      string
}

func NewAnalysisHandler(analysisUseCase domain.AnalysisUseCase) *AnalysisHandler {
	heatmapDir := "./uploads/heatmaps"
	if err := os.MkdirAll(heatmapDir, 0755); err != nil {
		log.Printf("Failed to create heatmap directory: %v", err)
	}

	return &AnalysisHandler{
		analysisUseCase: analysisUseCase,
		heatmapDir:      heatmapDir,
	}
}

// RunAnalysis запускает AI-анализ изображения
// POST /api/analysis/analyze
func (h *AnalysisHandler) RunAnalysis(c *gin.Context) {
	var req domain.AnalyzeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: err.Error()})
		return
	}

	log.Printf("[RunAnalysis] Starting analysis for image=%s, patient=%s", req.ImageID, req.PatientID)

	result, err := h.analysisUseCase.Analyze(req.ImageID, req.PatientID)
	if err != nil {
		log.Printf("[RunAnalysis] Analysis failed: %v", err)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: err.Error()})
		return
	}

	log.Printf("[RunAnalysis] Analysis completed: ID=%s", result.ID)
	c.JSON(http.StatusOK, result)
}

// GetStats возвращает статистику для Dashboard
// GET /api/analysis/stats
func (h *AnalysisHandler) GetStats(c *gin.Context) {
	stats, err := h.analysisUseCase.GetStats()
	if err != nil {
		log.Printf("[GetStats] Error: %v", err)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: err.Error()})
		return
	}

	c.JSON(http.StatusOK, stats)
}

// GetAll возвращает все анализы
// GET /api/analysis/all
func (h *AnalysisHandler) GetAll(c *gin.Context) {
	results, err := h.analysisUseCase.GetAll()
	if err != nil {
		log.Printf("[GetAll] Error: %v", err)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: err.Error()})
		return
	}

	if results == nil {
		results = []domain.AnalysisResult{}
	}

	c.JSON(http.StatusOK, results)
}

// GetByImageID возвращает анализ по ID изображения
// GET /api/analysis/image/:imageId
func (h *AnalysisHandler) GetByImageID(c *gin.Context) {
	imageID := c.Param("imageId")

	result, err := h.analysisUseCase.GetByImageID(imageID)
	if err != nil {
		log.Printf("[GetByImageID] Not found for image=%s: %v", imageID, err)
		c.JSON(http.StatusNotFound, ErrorResponse{Error: "analysis not found"})
		return
	}

	c.JSON(http.StatusOK, result)
}

// GetByPatientID возвращает анализы пациента
// GET /api/analysis/patient/:patientId
func (h *AnalysisHandler) GetByPatientID(c *gin.Context) {
	patientID := c.Param("patientId")

	results, err := h.analysisUseCase.GetByPatientID(patientID)
	if err != nil {
		log.Printf("[GetByPatientID] Error for patient=%s: %v", patientID, err)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: err.Error()})
		return
	}

	if results == nil {
		results = []domain.AnalysisResult{}
	}

	c.JSON(http.StatusOK, results)
}

// ServeHeatmap отдает файл heatmap PNG
// GET /api/analysis/heatmap/:id
func (h *AnalysisHandler) ServeHeatmap(c *gin.Context) {
	analysisID := c.Param("id")

	fileName := analysisID + ".png"
	filePath := filepath.Join(h.heatmapDir, fileName)

	if _, err := os.Stat(filePath); os.IsNotExist(err) {
		log.Printf("[ServeHeatmap] Heatmap not found: %s", filePath)
		c.JSON(http.StatusNotFound, ErrorResponse{Error: "heatmap not found"})
		return
	}

	c.File(filePath)
}

// DeleteAnalysis удаляет результат анализа
// DELETE /api/analysis/:id
func (h *AnalysisHandler) DeleteAnalysis(c *gin.Context) {
	id := c.Param("id")

	if err := h.analysisUseCase.Delete(id); err != nil {
		log.Printf("[DeleteAnalysis] Error deleting analysis %s: %v", id, err)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: err.Error()})
		return
	}

	log.Printf("[DeleteAnalysis] Analysis deleted: %s", id)
	c.JSON(http.StatusOK, gin.H{"message": "analysis deleted"})
}

// GetByID возвращает результат анализа по ID
// GET /api/analysis/:id
func (h *AnalysisHandler) GetByID(c *gin.Context) {
	id := c.Param("id")

	result, err := h.analysisUseCase.GetByID(id)
	if err != nil {
		log.Printf("[GetByID] Not found: %s: %v", id, err)
		c.JSON(http.StatusNotFound, ErrorResponse{Error: "analysis not found"})
		return
	}

	c.JSON(http.StatusOK, result)
}
