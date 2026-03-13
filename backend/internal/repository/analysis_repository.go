package repository

import (
	"database/sql"
	"errors"
	"fmt"
	"medical-ai-backend/internal/domain"
)

// =====================================================
// AnalysisResultRepository
// =====================================================

type AnalysisResultRepository struct {
	db *sql.DB
}

func NewAnalysisResultRepository(db *sql.DB) domain.AnalysisResultRepository {
	return &AnalysisResultRepository{db: db}
}

func (r *AnalysisResultRepository) Create(result *domain.AnalysisResult) error {
	query := `
		INSERT INTO analysis_results (
			id, image_id, patient_id, image_type, overall_classification,
			heatmap_path, processing_time_ms, status, error_message, created_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
	`
	_, err := r.db.Exec(
		query,
		result.ID,
		result.ImageID,
		result.PatientID,
		result.ImageType,
		result.OverallClassification,
		result.HeatmapPath,
		result.ProcessingTimeMs,
		result.Status,
		result.ErrorMessage,
		result.CreatedAt,
	)
	return err
}

func (r *AnalysisResultRepository) GetByID(id string) (*domain.AnalysisResult, error) {
	query := `
		SELECT ar.id, ar.image_id, ar.patient_id, COALESCE(p.full_name, '') AS patient_name,
			   ar.image_type, ar.overall_classification,
			   ar.heatmap_path, ar.processing_time_ms, ar.status, ar.error_message, ar.created_at
		FROM analysis_results ar
		LEFT JOIN patients p ON ar.patient_id = p.id
		WHERE ar.id = $1
	`
	result := &domain.AnalysisResult{}
	err := r.db.QueryRow(query, id).Scan(
		&result.ID,
		&result.ImageID,
		&result.PatientID,
		&result.PatientName,
		&result.ImageType,
		&result.OverallClassification,
		&result.HeatmapPath,
		&result.ProcessingTimeMs,
		&result.Status,
		&result.ErrorMessage,
		&result.CreatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, errors.New("analysis result not found")
	}
	if err != nil {
		return nil, err
	}
	return result, nil
}

func (r *AnalysisResultRepository) GetByImageID(imageID string) (*domain.AnalysisResult, error) {
	query := `
		SELECT ar.id, ar.image_id, ar.patient_id, COALESCE(p.full_name, '') AS patient_name,
			   ar.image_type, ar.overall_classification,
			   ar.heatmap_path, ar.processing_time_ms, ar.status, ar.error_message, ar.created_at
		FROM analysis_results ar
		LEFT JOIN patients p ON ar.patient_id = p.id
		WHERE ar.image_id = $1
		ORDER BY ar.created_at DESC
		LIMIT 1
	`
	result := &domain.AnalysisResult{}
	err := r.db.QueryRow(query, imageID).Scan(
		&result.ID,
		&result.ImageID,
		&result.PatientID,
		&result.PatientName,
		&result.ImageType,
		&result.OverallClassification,
		&result.HeatmapPath,
		&result.ProcessingTimeMs,
		&result.Status,
		&result.ErrorMessage,
		&result.CreatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, errors.New("analysis result not found")
	}
	if err != nil {
		return nil, err
	}
	return result, nil
}

func (r *AnalysisResultRepository) GetByPatientID(patientID string) ([]domain.AnalysisResult, error) {
	query := `
		SELECT ar.id, ar.image_id, ar.patient_id, COALESCE(p.full_name, '') AS patient_name,
			   ar.image_type, ar.overall_classification,
			   ar.heatmap_path, ar.processing_time_ms, ar.status, ar.error_message, ar.created_at
		FROM analysis_results ar
		LEFT JOIN patients p ON ar.patient_id = p.id
		WHERE ar.patient_id = $1
		ORDER BY ar.created_at DESC
	`
	rows, err := r.db.Query(query, patientID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var results []domain.AnalysisResult
	for rows.Next() {
		var result domain.AnalysisResult
		err := rows.Scan(
			&result.ID,
			&result.ImageID,
			&result.PatientID,
			&result.PatientName,
			&result.ImageType,
			&result.OverallClassification,
			&result.HeatmapPath,
			&result.ProcessingTimeMs,
			&result.Status,
			&result.ErrorMessage,
			&result.CreatedAt,
		)
		if err != nil {
			return nil, err
		}
		results = append(results, result)
	}

	return results, nil
}

func (r *AnalysisResultRepository) GetAll() ([]domain.AnalysisResult, error) {
	query := `
		SELECT ar.id, ar.image_id, ar.patient_id, COALESCE(p.full_name, '') AS patient_name,
			   ar.image_type, ar.overall_classification,
			   ar.heatmap_path, ar.processing_time_ms, ar.status, ar.error_message, ar.created_at
		FROM analysis_results ar
		LEFT JOIN patients p ON ar.patient_id = p.id
		ORDER BY ar.created_at DESC
	`
	rows, err := r.db.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var results []domain.AnalysisResult
	for rows.Next() {
		var result domain.AnalysisResult
		err := rows.Scan(
			&result.ID,
			&result.ImageID,
			&result.PatientID,
			&result.PatientName,
			&result.ImageType,
			&result.OverallClassification,
			&result.HeatmapPath,
			&result.ProcessingTimeMs,
			&result.Status,
			&result.ErrorMessage,
			&result.CreatedAt,
		)
		if err != nil {
			return nil, err
		}
		results = append(results, result)
	}

	return results, nil
}

func (r *AnalysisResultRepository) Update(ar *domain.AnalysisResult) error {
	query := `
		UPDATE analysis_results
		SET image_type = $1, overall_classification = $2, heatmap_path = $3,
		    processing_time_ms = $4, status = $5, error_message = $6
		WHERE id = $7
	`
	result, err := r.db.Exec(
		query,
		ar.ImageType,
		ar.OverallClassification,
		ar.HeatmapPath,
		ar.ProcessingTimeMs,
		ar.Status,
		ar.ErrorMessage,
		ar.ID,
	)
	if err != nil {
		return err
	}
	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rowsAffected == 0 {
		return errors.New("analysis result not found")
	}
	return nil
}

func (r *AnalysisResultRepository) Delete(id string) error {
	result, err := r.db.Exec("DELETE FROM analysis_results WHERE id = $1", id)
	if err != nil {
		return err
	}
	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rowsAffected == 0 {
		return errors.New("analysis result not found")
	}
	return nil
}

func (r *AnalysisResultRepository) GetStats() (*domain.DashboardStats, error) {
	stats := &domain.DashboardStats{}

	err := r.db.QueryRow(`
		SELECT
			COUNT(*) FILTER (WHERE status = 'completed'),
			COUNT(*) FILTER (WHERE status = 'completed' AND overall_classification = 'normal'),
			COUNT(*) FILTER (WHERE status = 'completed' AND overall_classification = 'pathology'),
			COALESCE(AVG(processing_time_ms) FILTER (WHERE status = 'completed'), 0),
			COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE),
			(SELECT COUNT(*) FROM patients)
		FROM analysis_results
	`).Scan(
		&stats.TotalAnalyses,
		&stats.NormalCount,
		&stats.PathologyCount,
		&stats.AvgProcessingMs,
		&stats.TodayCount,
		&stats.TotalPatients,
	)
	if err != nil {
		return nil, err
	}

	return stats, nil
}

// =====================================================
// AnalysisFindingRepository
// =====================================================

type AnalysisFindingRepository struct {
	db *sql.DB
}

func NewAnalysisFindingRepository(db *sql.DB) domain.AnalysisFindingRepository {
	return &AnalysisFindingRepository{db: db}
}

func (r *AnalysisFindingRepository) CreateBatch(findings []domain.AnalysisFinding) error {
	if len(findings) == 0 {
		return nil
	}

	query := "INSERT INTO analysis_findings (id, analysis_id, type, type_ru, severity, confidence, description) VALUES "
	args := make([]interface{}, 0, len(findings)*7)
	for i, f := range findings {
		if i > 0 {
			query += ", "
		}
		base := i * 7
		query += fmt.Sprintf("($%d, $%d, $%d, $%d, $%d, $%d, $%d)", base+1, base+2, base+3, base+4, base+5, base+6, base+7)
		args = append(args, f.ID, f.AnalysisID, f.Type, f.TypeRu, f.Severity, f.Confidence, f.Description)
	}

	_, err := r.db.Exec(query, args...)
	return err
}

func (r *AnalysisFindingRepository) GetByAnalysisID(analysisID string) ([]domain.AnalysisFinding, error) {
	query := `
		SELECT id, analysis_id, type, type_ru, severity, confidence, description
		FROM analysis_findings
		WHERE analysis_id = $1
		ORDER BY confidence DESC
	`
	rows, err := r.db.Query(query, analysisID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var findings []domain.AnalysisFinding
	for rows.Next() {
		var f domain.AnalysisFinding
		err := rows.Scan(&f.ID, &f.AnalysisID, &f.Type, &f.TypeRu, &f.Severity, &f.Confidence, &f.Description)
		if err != nil {
			return nil, err
		}
		findings = append(findings, f)
	}

	return findings, nil
}

func (r *AnalysisFindingRepository) DeleteByAnalysisID(analysisID string) error {
	_, err := r.db.Exec("DELETE FROM analysis_findings WHERE analysis_id = $1", analysisID)
	return err
}

// =====================================================
// AnalysisClassificationRepository
// =====================================================

type AnalysisClassificationRepository struct {
	db *sql.DB
}

func NewAnalysisClassificationRepository(db *sql.DB) domain.AnalysisClassificationRepository {
	return &AnalysisClassificationRepository{db: db}
}

func (r *AnalysisClassificationRepository) CreateBatch(classifications []domain.AnalysisClassification) error {
	if len(classifications) == 0 {
		return nil
	}

	query := "INSERT INTO analysis_classifications (id, analysis_id, class_name, class_name_ru, confidence, threshold, is_positive) VALUES "
	args := make([]interface{}, 0, len(classifications)*7)
	for i, c := range classifications {
		if i > 0 {
			query += ", "
		}
		base := i * 7
		query += fmt.Sprintf("($%d, $%d, $%d, $%d, $%d, $%d, $%d)", base+1, base+2, base+3, base+4, base+5, base+6, base+7)
		args = append(args, c.ID, c.AnalysisID, c.ClassName, c.ClassNameRu, c.Confidence, c.Threshold, c.IsPositive)
	}

	_, err := r.db.Exec(query, args...)
	return err
}

func (r *AnalysisClassificationRepository) GetByAnalysisID(analysisID string) ([]domain.AnalysisClassification, error) {
	query := `
		SELECT id, analysis_id, class_name, class_name_ru, confidence, threshold, is_positive
		FROM analysis_classifications
		WHERE analysis_id = $1
		ORDER BY confidence DESC
	`
	rows, err := r.db.Query(query, analysisID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var classifications []domain.AnalysisClassification
	for rows.Next() {
		var c domain.AnalysisClassification
		err := rows.Scan(&c.ID, &c.AnalysisID, &c.ClassName, &c.ClassNameRu, &c.Confidence, &c.Threshold, &c.IsPositive)
		if err != nil {
			return nil, err
		}
		classifications = append(classifications, c)
	}

	return classifications, nil
}

func (r *AnalysisClassificationRepository) DeleteByAnalysisID(analysisID string) error {
	_, err := r.db.Exec("DELETE FROM analysis_classifications WHERE analysis_id = $1", analysisID)
	return err
}
