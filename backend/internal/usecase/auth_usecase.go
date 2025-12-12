package usecase

import (
	"errors"
	"fmt"
	"medical-ai-backend/internal/domain"
	"medical-ai-backend/internal/repository"
	"medical-ai-backend/pkg/jwt"
	"time"

	"golang.org/x/crypto/bcrypt"
)

type AuthUseCase struct {
	userRepo   *repository.UserRepository
	jwtManager *jwt.Manager
}

func NewAuthUseCase(userRepo *repository.UserRepository, jwtManager *jwt.Manager) *AuthUseCase {
	return &AuthUseCase{
		userRepo:   userRepo,
		jwtManager: jwtManager,
	}
}

func (uc *AuthUseCase) Register(req domain.RegisterRequest) (*domain.AuthResponse, error) {
	// Проверяем, не занят ли email
	exists, err := uc.userRepo.EmailExists(req.Email)
	if err != nil {
		return nil, err
	}
	if exists {
		return nil, errors.New("email already exists")
	}

	// Хешируем пароль
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	// Если роль не указана, по умолчанию doctor
	role := req.Role
	if role == "" {
		role = "doctor"
	}

	// Создаем пользователя с ID в формате UUID строки
	userID := fmt.Sprintf("%d", time.Now().UnixNano())
	user := &domain.User{
		ID:           userID,
		Email:        req.Email,
		PasswordHash: string(hashedPassword),
		Name:         req.Name,
		Role:         role,
		CreatedAt:    time.Now(),
	}

	if err := uc.userRepo.Create(user); err != nil {
		return nil, err
	}

	// Генерируем токен
	token, err := uc.jwtManager.GenerateToken(user.ID, user.Email, user.Role)
	if err != nil {
		return nil, err
	}

	return &domain.AuthResponse{
		Token: token,
		User:  *user,
	}, nil
}

func (uc *AuthUseCase) Login(req domain.LoginRequest) (*domain.AuthResponse, error) {
	// Ищем пользователя
	user, err := uc.userRepo.GetByEmail(req.Email)
	if err != nil {
		return nil, errors.New("invalid email or password")
	}

	// Проверяем пароль
	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)); err != nil {
		return nil, errors.New("invalid email or password")
	}

	// Генерируем токен
	token, err := uc.jwtManager.GenerateToken(user.ID, user.Email, user.Role)
	if err != nil {
		return nil, err
	}

	return &domain.AuthResponse{
		Token: token,
		User:  *user,
	}, nil
}

func (uc *AuthUseCase) GetUserByID(id string) (*domain.User, error) {
	return uc.userRepo.GetByID(id)
}
