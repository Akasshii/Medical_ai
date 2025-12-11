import api from './axios'
import type { ApiResponse } from '@/types/api'
import type { AnalysisRequest, AnalysisResult } from '@/types/analysis'

export const analysisApi = {

  analyzeImage: async (request: AnalysisRequest): Promise<AnalysisResult> => {
    const formData = new FormData()
    formData.append('studyId', request.studyId)
    formData.append('image', request.imageFile)

    const { data } = await api.post<ApiResponse<AnalysisResult>>(
      '/analysis/analyze',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    )
    return data.data!
  },

  // Получить результат анализа
  getAnalysisResult: async (id: string): Promise<AnalysisResult> => {
    const { data } = await api.get<ApiResponse<AnalysisResult>>(`/analysis/${id}`)
    return data.data!
  },

  // Получить все анализы исследования
  getStudyAnalyses: async (studyId: string): Promise<AnalysisResult[]> => {
    const { data } = await api.get<ApiResponse<AnalysisResult[]>>(
      `/analysis/study/${studyId}`
    )
    return data.data!
  },
}