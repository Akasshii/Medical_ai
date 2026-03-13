package main

import (
	"log"
	"medical-ai-backend/internal/config"
	"medical-ai-backend/internal/handler"
	"medical-ai-backend/internal/middleware"
	"medical-ai-backend/internal/repository"
	"medical-ai-backend/internal/usecase"
	"medical-ai-backend/pkg/database"
	"medical-ai-backend/pkg/jwt"

	"github.com/gin-gonic/gin"
)

func main() {
	// Загружаем конфигурацию
	cfg, err := config.Load()
	if err != nil {
		log.Fatal("Failed to load config:", err)
	}

	// Подключаемся к БД
	db, err := database.NewPostgresDB(database.Config{
		Host:     cfg.Database.Host,
		Port:     cfg.Database.Port,
		User:     cfg.Database.User,
		Password: cfg.Database.Password,
		DBName:   cfg.Database.DBName,
		SSLMode:  cfg.Database.SSLMode,
	})
	if err != nil {
		log.Fatal("Failed to connect to database:", err)
	}
	defer db.Close()

	log.Println("Successfully connected to database")

	// Запускаем миграции (для Render/production)
	if err := database.RunMigrations(db); err != nil {
		log.Printf("Warning: Migration error (may be expected if tables exist): %v", err)
	}
	log.Printf("CORS allowed origins: %v", cfg.CORS.AllowedOrigins)

	// Инициализируем JWT Manager
	jwtManager := jwt.NewManager(cfg.JWT.Secret, cfg.JWT.ExpirationHours)

	// Инициализируем репозитории
	userRepo := repository.NewUserRepository(db)
	patientRepo := repository.NewPatientRepository(db)
	imageRepo := repository.NewMedicalImageRepository(db)
	analysisResultRepo := repository.NewAnalysisResultRepository(db)
	analysisFindingRepo := repository.NewAnalysisFindingRepository(db)
	analysisClassificationRepo := repository.NewAnalysisClassificationRepository(db)

	// Инициализируем use cases
	authUseCase := usecase.NewAuthUseCase(userRepo, jwtManager)
	patientUseCase := usecase.NewPatientUseCase(patientRepo)
	imageUseCase := usecase.NewMedicalImageUseCase(imageRepo)
	analysisUseCase := usecase.NewAnalysisUseCase(
		analysisResultRepo,
		analysisFindingRepo,
		analysisClassificationRepo,
		imageRepo,
		cfg.MLService.URL,
		cfg.MLService.TimeoutSeconds,
	)

	// Инициализируем handlers
	authHandler := handler.NewAuthHandler(authUseCase)
	patientHandler := handler.NewPatientHandler(patientUseCase)
	uploadHandler := handler.NewUploadHandler(imageUseCase)
	analysisHandler := handler.NewAnalysisHandler(analysisUseCase)

	// Инициализируем middleware
	authMiddleware := middleware.NewAuthMiddleware(jwtManager)

	// Настраиваем Gin
	gin.SetMode(cfg.Server.Mode)
	router := gin.New()

	// Применяем базовые middleware
	router.Use(gin.Logger())
	router.Use(gin.Recovery())

	// Применяем CORS middleware ПЕРВЫМ
	router.Use(middleware.CORS(cfg.CORS.AllowedOrigins))

	// Health check
	router.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"status": "ok",
			"message": "Medical AI Backend is running",
		})
	})

	// API routes
	api := router.Group("/api")
	{
		// Auth routes (публичные)
		auth := api.Group("/auth")
		{
			auth.POST("/register", authHandler.Register)
			auth.POST("/login", authHandler.Login)
			auth.GET("/me", authMiddleware.Authenticate(), authHandler.GetMe)
		}

		// Patient routes (защищенные)
		patients := api.Group("/patients")
		{
			patients.GET("", authMiddleware.Authenticate(), patientHandler.GetAllPatients)
			patients.POST("", authMiddleware.Authenticate(), patientHandler.CreatePatient)
			patients.GET("/:id", authMiddleware.Authenticate(), patientHandler.GetPatient)
			patients.PUT("/:id", authMiddleware.Authenticate(), patientHandler.UpdatePatient)
			patients.DELETE("/:id", authMiddleware.Authenticate(), patientHandler.DeletePatient)
		}

		// Upload routes (защищенные)
		upload := api.Group("/upload")
		{
			upload.POST("", authMiddleware.Authenticate(), uploadHandler.UploadImage)
			upload.GET("/patient/:patientId", authMiddleware.Authenticate(), uploadHandler.GetPatientImages)
			upload.GET("/image/:id", uploadHandler.ServeImage) // Публичный доступ для отображения в <img>
			upload.DELETE("/image/:id", authMiddleware.Authenticate(), uploadHandler.DeleteImage)
		}

		// Analysis routes (AI-анализ)
		analysis := api.Group("/analysis")
		{
			analysis.POST("/analyze", authMiddleware.Authenticate(), analysisHandler.RunAnalysis)
			analysis.GET("/stats", authMiddleware.Authenticate(), analysisHandler.GetStats)
			analysis.GET("/all", authMiddleware.Authenticate(), analysisHandler.GetAll)
			analysis.GET("/image/:imageId", authMiddleware.Authenticate(), analysisHandler.GetByImageID)
			analysis.GET("/patient/:patientId", authMiddleware.Authenticate(), analysisHandler.GetByPatientID)
			analysis.GET("/heatmap/:id", analysisHandler.ServeHeatmap) // Публичный доступ для <img>
			analysis.GET("/:id", authMiddleware.Authenticate(), analysisHandler.GetByID)
			analysis.DELETE("/:id", authMiddleware.Authenticate(), analysisHandler.DeleteAnalysis)
		}
	}

	// Статические файлы (для отдачи изображений)
	router.Static("/uploads", "./uploads")

	// Запускаем сервер
	address := ":" + cfg.Server.Port
	log.Printf("Server starting on %s", address)
	if err := router.Run(address); err != nil {
		log.Fatal("Failed to start server:", err)
	}
}
