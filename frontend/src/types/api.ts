export interface ApiResponse<T> {
    success: boolean
    data?: T
    error?: string
    message?: string
  }
  
  export interface PaginatedResponse<T> {
    data: T[]
    total: number
    page: number
    pageSize: number
    totalPages: number
  }
  
  export interface User {
    id: string
    email: string
    name: string
    role: 'admin' | 'doctor' | 'radiologist' | 'technician'
    avatar?: string
    createdAt: string
  }
  
  export interface LoginRequest {
    email: string
    password: string
  }
  
  export interface LoginResponse {
    user: User
    token: string
    refreshToken: string
  }