export interface AnalysisRequest {
    studyId: string
    imageFile: File
  }
  
  export interface AnalysisResult {
    id: string
    studyId: string
    classification: 'normal' | 'pathology'
    confidence: number
    findings: Finding[]
    segmentationUrl?: string
    heatmapUrl?: string
    processingTime: number
    aiModelVersion: string
    createdAt: string
  }
  
  export interface Finding {
    id: string
    type: string
    location: string
    severity: 'low' | 'medium' | 'high'
    description: string
    boundingBox?: BoundingBox
  }
  
  export interface BoundingBox {
    x: number
    y: number
    width: number
    height: number
  }
  
  export interface Diagnosis {
    id: string
    studyId: string
    analysisId: string
    radiologistId: string
    diagnosis: string
    notes?: string
    status: 'draft' | 'final'
    createdAt: string
    updatedAt: string
  }