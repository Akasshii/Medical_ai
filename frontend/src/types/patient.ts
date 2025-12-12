export interface Patient {
  id: string
  fullName: string
  dateOfBirth: string
  gender: 'male' | 'female'
  medicalRecordNumber: string
  phone?: string
  email?: string
  address?: string
  lastVisit?: string
  status: 'active' | 'archived'
  photoUrl?: string
  createdAt: string
  updatedAt: string
}

export interface Study {
  id: string
  patientId: string
  studyDate: string
  modality: 'XR' | 'CT' | 'MRI'
  bodyPart: 'chest' | 'abdomen' | 'extremities' | 'head'
  status: 'pending' | 'completed' | 'analyzing' | 'reported'
  imageUrl?: string
  thumbnailUrl?: string
  description?: string
}

export interface CreatePatientDTO {
  fullName: string
  dateOfBirth: string
  gender: 'male' | 'female'
  medicalRecordNumber: string
  phone?: string
  email?: string
  address?: string
  status: 'active' | 'archived'
  photoUrl?: string
}

export interface UpdatePatientDTO {
  fullName?: string
  dateOfBirth?: string
  gender?: 'male' | 'female'
  medicalRecordNumber?: string
  phone?: string
  email?: string
  address?: string
  status?: 'active' | 'archived'
  photoUrl?: string
}
