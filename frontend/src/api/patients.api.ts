import api from './axios'
import { ApiResponse, PaginatedResponse } from '@/types/api'
import { Patient, Study, CreatePatientDTO } from '@/types/patient'

export const patientsApi = {
  // Получить список пациентов
  getPatients: async (
    page: number = 1,
    pageSize: number = 10,
    search?: string
  ): Promise<PaginatedResponse<Patient>> => {
    const { data } = await api.get<ApiResponse<PaginatedResponse<Patient>>>('/patients', {
      params: { page, pageSize, search },
    })
    return data.data!
  },

  // Получить пациента по ID
  getPatientById: async (id: string): Promise<Patient> => {
    const { data } = await api.get<ApiResponse<Patient>>(`/patients/${id}`)
    return data.data!
  },

  // Создать пациента
  createPatient: async (patient: CreatePatientDTO): Promise<Patient> => {
    const { data } = await api.post<ApiResponse<Patient>>('/patients', patient)
    return data.data!
  },

  // Получить исследования пациента
  getPatientStudies: async (patientId: string): Promise<Study[]> => {
    const { data } = await api.get<ApiResponse<Study[]>>(`/patients/${patientId}/studies`)
    return data.data!
  },
}