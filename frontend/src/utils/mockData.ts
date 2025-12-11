import type { Patient, Study } from '@/types/patient'
import type { AnalysisResult } from '@/types/analysis'
import type { Report } from '@/types/report'

export const mockPatients: Patient[] = [
  {
    id: '1',
    fullName: 'Иванов Иван Иванович',
    dateOfBirth: '1985-03-15',
    gender: 'male',
    medicalRecordNumber: 'MRN001234',
    phone: '+7 (912) 345-67-89',
    email: 'ivanov@example.com',
    address: 'г. Чайковский, ул. Ленина, д. 10, кв. 5',
    lastVisit: '2024-01-15T10:30:00',
    status: 'active',
    createdAt: '2023-01-10T09:00:00',
    updatedAt: '2024-01-15T10:30:00',
  },
  {
    id: '2',
    fullName: 'Петрова Мария Сергеевна',
    dateOfBirth: '1992-07-22',
    gender: 'female',
    medicalRecordNumber: 'MRN001235',
    phone: '+7 (912) 345-67-90',
    email: 'petrova@example.com',
    address: 'г. Чайковский, ул. Мира, д. 15, кв. 12',
    lastVisit: '2024-01-14T14:20:00',
    status: 'active',
    createdAt: '2023-02-20T11:00:00',
    updatedAt: '2024-01-14T14:20:00',
  },
  {
    id: '3',
    fullName: 'Сидоров Петр Александрович',
    dateOfBirth: '1978-11-30',
    gender: 'male',
    medicalRecordNumber: 'MRN001236',
    phone: '+7 (912) 345-67-91',
    address: 'г. Чайковский, пр. Победы, д. 20',
    lastVisit: '2024-01-10T09:15:00',
    status: 'active',
    createdAt: '2023-03-05T10:00:00',
    updatedAt: '2024-01-10T09:15:00',
  },
  {
    id: '4',
    fullName: 'Козлова Анна Викторовна',
    dateOfBirth: '2001-05-18',
    gender: 'female',
    medicalRecordNumber: 'MRN001237',
    phone: '+7 (912) 345-67-92',
    email: 'kozlova@example.com',
    lastVisit: '2024-01-08T16:45:00',
    status: 'active',
    createdAt: '2023-06-12T13:00:00',
    updatedAt: '2024-01-08T16:45:00',
  },
]

export const mockStudies: Study[] = [
  {
    id: 'study-1',
    patientId: '1',
    studyDate: '2024-01-15T10:30:00',
    modality: 'XR',
    bodyPart: 'chest',
    status: 'completed',
    imageUrl: 'https://via.placeholder.com/512x512/1a1a1a/ffffff?text=Chest+X-Ray',
    thumbnailUrl: 'https://via.placeholder.com/150x150/1a1a1a/ffffff?text=Chest',
    description: 'Рентгенография органов грудной клетки в прямой проекции',
  },
  {
    id: 'study-2',
    patientId: '2',
    studyDate: '2024-01-14T14:20:00',
    modality: 'XR',
    bodyPart: 'chest',
    status: 'analyzing',
    thumbnailUrl: 'https://via.placeholder.com/150x150/1a1a1a/ffffff?text=Chest',
    description: 'Контрольная рентгенография ОГК',
  },
  {
    id: 'study-3',
    patientId: '1',
    studyDate: '2024-01-10T11:00:00',
    modality: 'XR',
    bodyPart: 'abdomen',
    status: 'reported',
    imageUrl: 'https://via.placeholder.com/512x512/1a1a1a/ffffff?text=Abdomen+X-Ray',
    thumbnailUrl: 'https://via.placeholder.com/150x150/1a1a1a/ffffff?text=Abdomen',
    description: 'Обзорная рентгенография брюшной полости',
  },
]

export const mockAnalysisResults: AnalysisResult[] = [
  {
    id: 'analysis-1',
    studyId: 'study-1',
    classification: 'normal',
    confidence: 0.94,
    findings: [],
    processingTime: 1.2,
    aiModelVersion: 'v1.0.0',
    createdAt: '2024-01-15T10:35:00',
  },
  {
    id: 'analysis-2',
    studyId: 'study-3',
    classification: 'pathology',
    confidence: 0.87,
    findings: [
      {
        id: 'finding-1',
        type: 'Инфильтрация',
        location: 'Нижняя доля правого легкого',
        severity: 'medium',
        description: 'Обнаружена зона повышенной плотности, требуется дополнительное обследование',
        boundingBox: {
          x: 250,
          y: 300,
          width: 80,
          height: 60,
        },
      },
    ],
    segmentationUrl: 'https://via.placeholder.com/512x512/1a1a1a/ff0000?text=Segmentation',
    heatmapUrl: 'https://via.placeholder.com/512x512/1a1a1a/ffff00?text=Heatmap',
    processingTime: 2.5,
    aiModelVersion: 'v1.0.0',
    createdAt: '2024-01-10T11:05:00',
  },
]

// Статистика для Dashboard
export const mockDashboardStats = {
  totalPatients: 127,
  todayStudies: 8,
  pendingAnalysis: 3,
  completedToday: 5,
  aiAccuracy: 0.93,
  diagnosesTotal: 2340,
  diagnosesToday: 18,
  avgProcessingTime: 1.8,
  uptime: 99.3,
  alertsToday: 1,
  recentStudies: mockStudies.slice(0, 3),
  analysisStats: {
    normal: 78,
    pathology: 22,
  },
}

export const mockSystemLoad = [
  { time: '09:00', load: 0.35 },
  { time: '10:00', load: 0.5 },
  { time: '11:00', load: 0.62 },
  { time: '12:00', load: 0.58 },
  { time: '13:00', load: 0.45 },
  { time: '14:00', load: 0.4 },
  { time: '15:00', load: 0.55 },
  { time: '16:00', load: 0.6 },
]

export const mockReports: Report[] = [
  {
    id: 'report-001',
    title: 'Еженедельный отчет по качеству модели',
    createdAt: '2024-01-15T18:00:00',
    author: 'Д-р Смирнова',
    summary:
      'Модель демонстрирует стабильную точность. Внимание к случаям низкой контрастности, где падает recall.',
    metrics: {
      accuracy: 0.93,
      precision: 0.91,
      recall: 0.89,
      f1: 0.90,
      processedStudies: 142,
      avgProcessingTime: 1.8,
      anomalies: 3,
      uptime: 99.3,
    },
    findings: [
      {
        id: 'f1',
        title: 'Снижение recall на низкой контрастности',
        description: 'На снимках с низким SNR модель чаще пропускает мелкие инфильтрации.',
        severity: 'medium',
      },
      {
        id: 'f2',
        title: 'Повышенное время обработки в пиковые часы',
        description: 'Среднее время выросло до 2.4 c в окне 10:00-12:00.',
        severity: 'low',
      },
    ],
    recommendations: [
      'Добавить аугментации с шумом для повышения устойчивости к низкой контрастности.',
      'Включить авто-масштабирование под пиковой нагрузкой.',
      'Проверить очереди обработки для групповых загрузок.',
    ],
  },
  {
    id: 'report-002',
    title: 'Инцидент: ложноположительные патологии',
    createdAt: '2024-01-12T10:30:00',
    author: 'Д-р Иванов',
    summary:
      'Обнаружены 2 ложноположительных случая на нормальных снимках из-за артефактов разметки.',
    metrics: {
      accuracy: 0.91,
      precision: 0.88,
      recall: 0.90,
      f1: 0.89,
      processedStudies: 95,
      avgProcessingTime: 1.7,
      anomalies: 2,
      uptime: 99.1,
    },
    findings: [
      {
        id: 'f3',
        title: 'Артефакт разметки',
        description: 'Маркер ECG на снимке попал в полигон сегментации, вызвав ложную патологию.',
        severity: 'medium',
      },
    ],
    recommendations: [
      'Фильтровать снимки с внешними артефактами перед анализом.',
      'Добавить правило пост-обработки: игнорирование мелких объектов вне анатомических зон.',
    ],
  },
]