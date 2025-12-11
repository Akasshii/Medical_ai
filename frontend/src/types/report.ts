export interface ReportMetric {
  accuracy: number
  precision: number
  recall: number
  f1: number
  processedStudies: number
  avgProcessingTime: number // seconds
  anomalies: number
  uptime: number // percent
}

export interface ReportFinding {
  id: string
  title: string
  description: string
  severity: 'low' | 'medium' | 'high'
}

export interface Report {
  id: string
  title: string
  createdAt: string
  author: string
  summary: string
  metrics: ReportMetric
  findings: ReportFinding[]
  recommendations: string[]
}

