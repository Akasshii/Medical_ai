import api from './axios'

export interface MedicalImage {
  id: string
  patientId: string
  fileName: string
  filePath: string
  fileSize: number
  mimeType: string
  imageType: string
  description?: string
  uploadedBy?: string
  createdAt: string
  updatedAt: string
}

export const uploadApi = {
  // Загрузить изображение
  uploadImage: async (
    file: File,
    patientId: string,
    imageType: string = 'xray',
    description?: string
  ): Promise<MedicalImage> => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('patientId', patientId)
    formData.append('imageType', imageType)
    if (description) {
      formData.append('description', description)
    }

    const { data } = await api.post<MedicalImage>('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return data
  },

  // Получить изображения пациента
  getPatientImages: async (patientId: string): Promise<MedicalImage[]> => {
    const { data } = await api.get<MedicalImage[]>(`/upload/patient/${patientId}`)
    return data
  },

  // Получить URL изображения
  getImageUrl: (imageId: string): string => {
    return `${import.meta.env.VITE_API_URL || 'http://localhost:8080/api'}/upload/image/${imageId}`
  },

  // Удалить изображение
  deleteImage: async (imageId: string): Promise<void> => {
    await api.delete(`/upload/image/${imageId}`)
  },
}
