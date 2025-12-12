import api from './axios'
import { LoginRequest, LoginResponse, RegisterRequest, User } from '@/types/api'

export const authApi = {
  // Регистрация
  register: async (credentials: RegisterRequest): Promise<LoginResponse> => {
    const { data } = await api.post<LoginResponse>('/auth/register', credentials)
    return data
  },

  // Вход
  login: async (credentials: LoginRequest): Promise<LoginResponse> => {
    const { data } = await api.post<LoginResponse>('/auth/login', credentials)
    return data
  },

  // Получить текущего пользователя
  getCurrentUser: async (): Promise<User> => {
    const { data } = await api.get<User>('/auth/me')
    return data
  },

  // Выход (только на клиенте, удаляем токен)
  logout: async (): Promise<void> => {
    return Promise.resolve()
  },
}
