export const ROUTES = {
    LOGIN: '/login',
    REGISTER: '/register',
    FORGOT_PASSWORD: '/forgot-password',
    DASHBOARD: '/',
    PATIENTS: '/patients',
    PATIENT_DETAIL: '/patients/:id',
    ANALYSIS: '/analysis',
    ANALYTICS: '/analytics',
    REFERENCE: '/reference',
    PROFILE: '/profile',
    SETTINGS: '/settings',
  } as const
  
  export const APP_NAME = 'МедИИ Система'
  export const APP_DESCRIPTION = 'Интеллектуальная система анализа рентгеновских снимков'
  
  export const STUDY_STATUS_LABELS = {
    pending: 'Ожидает',
    completed: 'Завершено',
    analyzing: 'Анализируется',
    reported: 'Отчет готов',
  } as const
  
  export const CLASSIFICATION_LABELS = {
    normal: 'Норма',
    pathology: 'Патология',
  } as const
  
  export const SEVERITY_LABELS = {
    low: 'Низкая',
    medium: 'Средняя',
    high: 'Высокая',
  } as const
  
  export const SEVERITY_COLORS = {
    low: '#52c41a',
    medium: '#faad14',
    high: '#f5222d',
  } as const