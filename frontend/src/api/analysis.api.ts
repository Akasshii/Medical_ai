import api from './axios'
import type { AnalysisResult, DashboardStats } from '@/types/analysis'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

export const analysisApi = {
  /** Запустить AI-анализ снимка */
  analyzeImage: async (imageId: string, patientId: string): Promise<AnalysisResult> => {
    const { data } = await api.post<AnalysisResult>('/analysis/analyze', {
      image_id: imageId,
      patient_id: patientId,
    })
    return data
  },

  /** Получить результат анализа по ID */
  getAnalysisById: async (id: string): Promise<AnalysisResult> => {
    const { data } = await api.get<AnalysisResult>(`/analysis/${id}`)
    return data
  },

  /** Получить анализы по изображению */
  getAnalysesByImageId: async (imageId: string): Promise<AnalysisResult[]> => {
    const { data } = await api.get<AnalysisResult[]>(`/analysis/image/${imageId}`)
    return data
  },

  /** Получить анализы пациента */
  getAnalysesByPatientId: async (patientId: string): Promise<AnalysisResult[]> => {
    const { data } = await api.get<AnalysisResult[]>(`/analysis/patient/${patientId}`)
    return data
  },

  /** Получить все анализы */
  getAllAnalyses: async (): Promise<AnalysisResult[]> => {
    const { data } = await api.get<AnalysisResult[]>('/analysis/all')
    return data
  },

  /** Получить статистику для Dashboard */
  getStats: async (): Promise<DashboardStats> => {
    const { data } = await api.get<DashboardStats>('/analysis/stats')
    return data
  },

  /** Удалить анализ */
  deleteAnalysis: async (id: string): Promise<void> => {
    await api.delete(`/analysis/${id}`)
  },

  /** Получить URL хитмапа */
  getHeatmapUrl: (analysisId: string): string => {
    return `${API_BASE_URL}/analysis/heatmap/${analysisId}`
  },
}
