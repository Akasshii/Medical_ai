import api from './axios'
import { Patient, CreatePatientDTO, UpdatePatientDTO } from '@/types/patient'

export const patientsApi = {
  // Получить список всех пациентов
  getPatients: async (): Promise<Patient[]> => {
    const { data } = await api.get<Patient[]>('/patients')
    return data
  },

  // Получить пациента по ID
  getPatientById: async (id: string): Promise<Patient> => {
    const { data } = await api.get<Patient>(`/patients/${id}`)
    return data
  },

  // Создать пациента
  createPatient: async (patient: CreatePatientDTO): Promise<Patient> => {
    const { data } = await api.post<Patient>('/patients', patient)
    return data
  },

  // Обновить пациента
  updatePatient: async (id: string, patient: UpdatePatientDTO): Promise<Patient> => {
    const { data } = await api.put<Patient>(`/patients/${id}`, patient)
    return data
  },

  // Удалить пациента
  deletePatient: async (id: string): Promise<void> => {
    await api.delete(`/patients/${id}`)
  },
}
