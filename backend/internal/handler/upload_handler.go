package handler

import (
	"fmt"
	"io"
	"log"
	"medical-ai-backend/internal/domain"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type UploadHandler struct {
	imageUseCase domain.MedicalImageUseCase
	uploadDir    string
}

func NewUploadHandler(imageUseCase domain.MedicalImageUseCase) *UploadHandler {
	uploadDir := "./uploads"
	// Создаем директорию если не существует
	if err := os.MkdirAll(uploadDir, 0755); err != nil {
		log.Printf("Failed to create upload directory: %v", err)
	}

	return &UploadHandler{
		imageUseCase: imageUseCase,
		uploadDir:    uploadDir,
	}
}

// UploadImage загружает медицинское изображение
func (h *UploadHandler) UploadImage(c *gin.Context) {
	log.Println("[UploadImage] Начало обработки загрузки файла")

	// Получаем параметры из формы
	patientID := c.PostForm("patientId")
	imageType := c.PostForm("imageType")
	description := c.PostForm("description")

	if patientID == "" {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "patientId is required"})
		return
	}

	if imageType == "" {
		imageType = "xray" // по умолчанию
	}

	// Получаем userID из контекста (установлен auth middleware)
	uploadedBy, _ := c.Get("userID")
	uploadedByStr := ""
	if uid, ok := uploadedBy.(string); ok {
		uploadedByStr = uid
	}

	// Получаем файл
	file, err := c.FormFile("file")
	if err != nil {
		log.Printf("[UploadImage] Ошибка получения файла: %v", err)
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "file is required"})
		return
	}

	log.Printf("[UploadImage] Получен файл: %s, размер: %d bytes", file.Filename, file.Size)

	// Проверяем MIME type
	mimeType := file.Header.Get("Content-Type")
	allowedTypes := []string{"image/jpeg", "image/png", "image/jpg", "application/dicom"}
	isAllowed := false
	for _, allowed := range allowedTypes {
		if mimeType == allowed || strings.HasPrefix(mimeType, allowed) {
			isAllowed = true
			break
		}
	}

	if !isAllowed {
		c.JSON(http.StatusBadRequest, ErrorResponse{
			Error: fmt.Sprintf("unsupported file type: %s. Allowed types: jpeg, png, dicom", mimeType),
		})
		return
	}

	// Создаем директорию для пациента
	patientDir := filepath.Join(h.uploadDir, patientID)
	if err := os.MkdirAll(patientDir, 0755); err != nil {
		log.Printf("[UploadImage] Ошибка создания директории: %v", err)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: "failed to create upload directory"})
		return
	}

	// Генерируем уникальное имя файла
	ext := filepath.Ext(file.Filename)
	fileName := fmt.Sprintf("%s%s", uuid.New().String(), ext)
	filePath := filepath.Join(patientDir, fileName)

	// Сохраняем файл
	src, err := file.Open()
	if err != nil {
		log.Printf("[UploadImage] Ошибка открытия файла: %v", err)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: "failed to open uploaded file"})
		return
	}
	defer src.Close()

	dst, err := os.Create(filePath)
	if err != nil {
		log.Printf("[UploadImage] Ошибка создания файла: %v", err)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: "failed to save file"})
		return
	}
	defer dst.Close()

	if _, err := io.Copy(dst, src); err != nil {
		log.Printf("[UploadImage] Ошибка копирования файла: %v", err)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: "failed to save file"})
		return
	}

	log.Printf("[UploadImage] Файл сохранен: %s", filePath)

	// Сохраняем информацию в БД
	image, err := h.imageUseCase.UploadImage(
		patientID,
		imageType,
		description,
		fileName,
		file.Size,
		mimeType,
		uploadedByStr,
	)
	if err != nil {
		log.Printf("[UploadImage] Ошибка сохранения в БД: %v", err)
		// Удаляем файл если не удалось сохранить в БД
		os.Remove(filePath)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: "failed to save image info"})
		return
	}

	log.Printf("[UploadImage] Изображение успешно загружено: ID=%s", image.ID)
	c.JSON(http.StatusCreated, image)
}

// GetPatientImages получает все изображения пациента
func (h *UploadHandler) GetPatientImages(c *gin.Context) {
	patientID := c.Param("patientId")

	log.Printf("[GetPatientImages] Запрос изображений для пациента: %s", patientID)

	images, err := h.imageUseCase.GetImagesByPatientID(patientID)
	if err != nil {
		log.Printf("[GetPatientImages] Ошибка: %v", err)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: err.Error()})
		return
	}

	log.Printf("[GetPatientImages] Найдено изображений: %d", len(images))
	c.JSON(http.StatusOK, images)
}

// ServeImage отдает файл изображения
func (h *UploadHandler) ServeImage(c *gin.Context) {
	imageID := c.Param("id")
	log.Printf("[ServeImage] Запрос изображения: %s", imageID)

	image, err := h.imageUseCase.GetImageByID(imageID)
	if err != nil {
		log.Printf("[ServeImage] Изображение не найдено в БД: %v", err)
		c.JSON(http.StatusNotFound, ErrorResponse{Error: "image not found"})
		return
	}

	// Формируем полный путь к файлу
	fullPath := filepath.Join(h.uploadDir, image.PatientID, image.FileName)
	log.Printf("[ServeImage] Полный путь к файлу: %s", fullPath)

	// Проверяем существование файла
	if _, err := os.Stat(fullPath); os.IsNotExist(err) {
		log.Printf("[ServeImage] Файл не найден на диске: %s", fullPath)
		c.JSON(http.StatusNotFound, ErrorResponse{Error: "file not found"})
		return
	}

	log.Printf("[ServeImage] Отправляем файл: %s", fullPath)
	c.File(fullPath)
}

// DeleteImage удаляет изображение
func (h *UploadHandler) DeleteImage(c *gin.Context) {
	imageID := c.Param("id")

	log.Printf("[DeleteImage] Удаление изображения: %s", imageID)

	// Получаем информацию о файле
	image, err := h.imageUseCase.GetImageByID(imageID)
	if err != nil {
		c.JSON(http.StatusNotFound, ErrorResponse{Error: "image not found"})
		return
	}

	// Удаляем из БД
	if err := h.imageUseCase.DeleteImage(imageID); err != nil {
		log.Printf("[DeleteImage] Ошибка удаления из БД: %v", err)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: err.Error()})
		return
	}

	// Удаляем файл
	fullPath := filepath.Join(h.uploadDir, image.PatientID, image.FileName)
	if err := os.Remove(fullPath); err != nil {
		log.Printf("[DeleteImage] Предупреждение: не удалось удалить файл: %v", err)
	}

	log.Printf("[DeleteImage] Изображение успешно удалено")
	c.JSON(http.StatusOK, gin.H{"message": "image deleted successfully"})
}
