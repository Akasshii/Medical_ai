import api from './axios'
import { ApiResponse, LoginRequest, LoginResponse, User } from '@/types/api'

export const authApi = {
  // Вход
  login: async (credentials: LoginRequest): Promise<LoginResponse> => {
    const { data } = await api.post<ApiResponse<LoginResponse>>('/auth/login', credentials)
    return data.data!
  },

  // Получить текущего пользователя
  getCurrentUser: async (): Promise<User> => {
    const { data } = await api.get<ApiResponse<User>>('/auth/me')
    return data.data!
  },

  // Выход
  logout: async (): Promise<void> => {
    await api.post('/auth/logout')
  },

  // Обновить токен
  refreshToken: async (refreshToken: string): Promise<LoginResponse> => {
    const { data } = await api.post<ApiResponse<LoginResponse>>('/auth/refresh', {
      refreshToken,
    })
    return data.data!
  },
}