export interface AnalysisResult {
  id: string
  imageId: string
  patientId: string
  patientName: string
  imageType: 'chest' | 'bone'
  overallClassification: 'normal' | 'pathology'
  heatmapPath: string | null
  processingTimeMs: number
  status: 'processing' | 'completed' | 'failed'
  errorMessage: string | null
  createdAt: string
  findings: AnalysisFinding[]
  classifications: AnalysisClassification[]
}

export interface AnalysisFinding {
  id: string
  analysisId: string
  type: string
  typeRu: string
  severity: 'low' | 'medium' | 'high'
  confidence: number
  description: string
}

export interface AnalysisClassification {
  id: string
  analysisId: string
  className: string
  classNameRu: string
  confidence: number
  threshold: number
  isPositive: boolean
}

export interface DashboardStats {
  totalAnalyses: number
  normalCount: number
  pathologyCount: number
  avgProcessingMs: number
  todayCount: number
  totalPatients: number
}
