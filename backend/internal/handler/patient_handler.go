package handler

import (
	"log"
	"medical-ai-backend/internal/domain"
	"medical-ai-backend/internal/usecase"
	"net/http"

	"github.com/gin-gonic/gin"
)

type PatientHandler struct {
	patientUseCase *usecase.PatientUseCase
}

func NewPatientHandler(patientUseCase *usecase.PatientUseCase) *PatientHandler {
	return &PatientHandler{
		patientUseCase: patientUseCase,
	}
}

func (h *PatientHandler) CreatePatient(c *gin.Context) {
	log.Println("[CreatePatient] Начало обработки запроса")

	var req domain.CreatePatientRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Printf("[CreatePatient] Ошибка парсинга JSON: %v", err)
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: err.Error()})
		return
	}

	log.Printf("[CreatePatient] Данные получены: %+v", req)

	patient, err := h.patientUseCase.CreatePatient(req)
	if err != nil {
		log.Printf("[CreatePatient] Ошибка создания пациента: %v", err)
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: err.Error()})
		return
	}

	log.Printf("[CreatePatient] Пациент успешно создан: ID=%s", patient.ID)
	c.JSON(http.StatusCreated, patient)
}

func (h *PatientHandler) GetPatient(c *gin.Context) {
	id := c.Param("id")
	
	patient, err := h.patientUseCase.GetPatient(id)
	if err != nil {
		c.JSON(http.StatusNotFound, ErrorResponse{Error: "patient not found"})
		return
	}

	c.JSON(http.StatusOK, patient)
}

func (h *PatientHandler) GetAllPatients(c *gin.Context) {
	log.Println("[GetAllPatients] Запрос списка пациентов")

	patients, err := h.patientUseCase.GetAllPatients()
	if err != nil {
		log.Printf("[GetAllPatients] Ошибка получения списка: %v", err)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: err.Error()})
		return
	}

	if patients == nil {
		patients = []domain.Patient{}
	}

	log.Printf("[GetAllPatients] Найдено пациентов: %d", len(patients))
	c.JSON(http.StatusOK, patients)
}

func (h *PatientHandler) UpdatePatient(c *gin.Context) {
	id := c.Param("id")

	var req domain.UpdatePatientRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: err.Error()})
		return
	}

	patient, err := h.patientUseCase.UpdatePatient(id, req)
	if err != nil {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: err.Error()})
		return
	}

	c.JSON(http.StatusOK, patient)
}

func (h *PatientHandler) DeletePatient(c *gin.Context) {
	id := c.Param("id")
	log.Printf("[DeletePatient] Удаление пациента ID=%s", id)

	if err := h.patientUseCase.DeletePatient(id); err != nil {
		log.Printf("[DeletePatient] Ошибка удаления: %v", err)
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: err.Error()})
		return
	}

	log.Printf("[DeletePatient] Пациент успешно удален: ID=%s", id)
	c.Status(http.StatusNoContent)
}
