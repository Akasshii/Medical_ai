import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Card,
  Col,
  Descriptions,
  Result,
  Row,
  Tag,
  Typography,
  Button,
  Tabs,
  Empty,
  Space,
  Timeline,
  Upload,
  message,
  Image,
  Divider,
  Spin,
  Modal,
} from 'antd'
import {
  ArrowLeftOutlined,
  CalendarOutlined,
  MedicineBoxOutlined,
  FileImageOutlined,
  UploadOutlined,
  UserOutlined,
  ExperimentOutlined,
} from '@ant-design/icons'
import { Patient } from '@/types/patient'
import type { AnalysisResult } from '@/types/analysis'
import { patientsApi } from '@/api/patients.api'
import { uploadApi, MedicalImage } from '@/api/upload.api'
import { analysisApi } from '@/api/analysis.api'
import { XRayViewer } from '@/components/analysis/XRayViewer'
import { ConfidenceChart } from '@/components/analysis/ConfidenceChart'
import { AnalysisCard } from '@/components/analysis/AnalysisCard'
import { calculateAge, formatDate } from '@/utils/formatters'
import { ROUTES, SEVERITY_COLORS } from '@/utils/constants'

const { Title, Text } = Typography

export const PatientDetailNewPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [patient, setPatient] = useState<Patient | null>(null)
  const [images, setImages] = useState<MedicalImage[]>([])
  const [analyses, setAnalyses] = useState<AnalysisResult[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [analyzingImageId, setAnalyzingImageId] = useState<string | null>(null)
  const [selectedAnalysis, setSelectedAnalysis] = useState<AnalysisResult | null>(null)

  useEffect(() => {
    loadPatient()
    loadImages()
    loadAnalyses()
  }, [id])

  const loadPatient = async () => {
    if (!id) return
    try {
      setLoading(true)
      const data = await patientsApi.getPatientById(id)
      setPatient(data)
    } catch (error) {
      console.error('Ошибка загрузки пациента:', error)
      message.error('Не удалось загрузить данные пациента')
    } finally {
      setLoading(false)
    }
  }

  const loadImages = async () => {
    if (!id) return
    try {
      const data = await uploadApi.getPatientImages(id)
      setImages(data || [])
    } catch (error) {
      console.error('Ошибка загрузки изображений:', error)
      setImages([])
    }
  }

  const loadAnalyses = async () => {
    if (!id) return
    try {
      const data = await analysisApi.getAnalysesByPatientId(id)
      setAnalyses(data || [])
    } catch (error) {
      console.error('Ошибка загрузки анализов:', error)
      setAnalyses([])
    }
  }

  const handleUpload = async (file: File) => {
    if (!id) return false
    setUploading(true)
    try {
      await uploadApi.uploadImage(file, id, 'xray', 'Рентгеновский снимок')
      message.success('Изображение успешно загружено')
      loadImages()
      return false
    } catch (error: any) {
      message.error(error?.response?.data?.error || 'Ошибка загрузки изображения')
      return false
    } finally {
      setUploading(false)
    }
  }

  const handleAnalyze = async (imageId: string) => {
    if (!id) return
    setAnalyzingImageId(imageId)
    try {
      message.loading({ content: 'AI-анализ запущен...', key: 'analyze', duration: 0 })
      await analysisApi.analyzeImage(imageId, id)
      message.success({ content: 'Анализ завершён!', key: 'analyze' })
      loadAnalyses()
    } catch (error: any) {
      message.error({
        content: error?.response?.data?.error || 'Ошибка при запуске анализа',
        key: 'analyze',
      })
    } finally {
      setAnalyzingImageId(null)
    }
  }

  const getAnalysesForImage = (imageId: string) =>
    analyses.filter((a) => a.imageId === imageId)

  if (loading) {
    return (
      <div className="page-container">
        <Card loading />
      </div>
    )
  }

  if (!patient) {
    return (
      <div className="page-container">
        <Result
          status="404"
          title="Пациент не найден"
          subTitle="Проверьте корректность ссылки"
          extra={
            <Button type="primary" onClick={() => navigate(ROUTES.PATIENTS)}>
              Назад к списку
            </Button>
          }
        />
      </div>
    )
  }

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase()

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate(ROUTES.PATIENTS)}
          style={{ marginBottom: 16 }}
        >
          Назад к списку
        </Button>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
          <div
            className="patient-avatar"
            style={{ width: 80, height: 80, fontSize: 32 }}
          >
            {getInitials(patient.fullName)}
          </div>

          <div style={{ flex: 1 }}>
            <Title level={2} style={{ margin: 0 }}>
              {patient.fullName}
            </Title>
            <Space size="middle" style={{ marginTop: 8 }}>
              <Text type="secondary">
                <UserOutlined /> {calculateAge(patient.dateOfBirth)} лет
              </Text>
              <Text type="secondary">
                <CalendarOutlined /> {formatDate(patient.dateOfBirth)}
              </Text>
              <Text type="secondary">
                <MedicineBoxOutlined /> {patient.medicalRecordNumber}
              </Text>
            </Space>
            <div style={{ marginTop: 8 }}>
              <Tag className="status-badge status-active">
                {patient.status === 'active' ? 'Активен' : 'Архив'}
              </Tag>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        defaultActiveKey="info"
        items={[
          {
            key: 'info',
            label: 'Общая информация',
            children: (
              <Row gutter={[16, 16]}>
                <Col xs={24} lg={12}>
                  <Card className="medical-card" title="Персональные данные" bordered={false}>
                    <Descriptions column={1} size="middle">
                      <Descriptions.Item label="ФИО">{patient.fullName}</Descriptions.Item>
                      <Descriptions.Item label="Возраст">{calculateAge(patient.dateOfBirth)} лет</Descriptions.Item>
                      <Descriptions.Item label="Дата рождения">{formatDate(patient.dateOfBirth)}</Descriptions.Item>
                      <Descriptions.Item label="Пол">{patient.gender === 'male' ? 'Мужской' : 'Женский'}</Descriptions.Item>
                      <Descriptions.Item label="Медицинский номер">{patient.medicalRecordNumber}</Descriptions.Item>
                    </Descriptions>
                  </Card>
                </Col>
                <Col xs={24} lg={12}>
                  <Card className="medical-card" title="Контактная информация" bordered={false}>
                    <Descriptions column={1} size="middle">
                      {patient.phone && <Descriptions.Item label="Телефон">{patient.phone}</Descriptions.Item>}
                      {patient.email && <Descriptions.Item label="Email">{patient.email}</Descriptions.Item>}
                      {patient.address && <Descriptions.Item label="Адрес">{patient.address}</Descriptions.Item>}
                      {!patient.phone && !patient.email && !patient.address && (
                        <Empty description="Контактная информация не указана" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                      )}
                    </Descriptions>
                  </Card>
                </Col>
              </Row>
            ),
          },
          {
            key: 'history',
            label: 'История визитов',
            children: (
              <Card className="medical-card" bordered={false}>
                <Timeline
                  items={[
                    {
                      color: 'blue',
                      children: (
                        <div>
                          <Text strong>Первичный прием</Text>
                          <br />
                          <Text type="secondary">{formatDate(patient.createdAt)}</Text>
                        </div>
                      ),
                    },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'images',
            label: (
              <span>
                <FileImageOutlined /> Рентгеновские снимки
              </span>
            ),
            children: (
              <Card className="medical-card" bordered={false}>
                <Space direction="vertical" size="large" style={{ width: '100%' }}>
                  <Upload.Dragger
                    name="file"
                    multiple
                    accept="image/*,.dcm"
                    beforeUpload={handleUpload}
                    showUploadList={true}
                    disabled={uploading}
                  >
                    <p className="ant-upload-drag-icon">
                      <UploadOutlined style={{ fontSize: 48, color: '#1890ff' }} />
                    </p>
                    <p className="ant-upload-text">
                      Нажмите или перетащите файлы для загрузки
                    </p>
                    <p className="ant-upload-hint">
                      Поддерживаются изображения и DICOM файлы (.dcm)
                    </p>
                  </Upload.Dragger>

                  <Divider>Загруженные снимки ({images.length})</Divider>

                  {images.length > 0 ? (
                    <Row gutter={[16, 16]}>
                      {images.map((img) => {
                        const imgAnalyses = getAnalysesForImage(img.id)
                        const isAnalyzing = analyzingImageId === img.id

                        return (
                          <Col key={img.id} xs={24} sm={12} md={8} lg={6}>
                            <Card size="small" style={{ overflow: 'hidden' }}>
                              <Image
                                src={uploadApi.getImageUrl(img.id)}
                                alt={img.fileName}
                                style={{ width: '100%', height: 180, objectFit: 'cover' }}
                              />
                              <div style={{ marginTop: 8 }}>
                                <Text type="secondary" style={{ fontSize: 12 }}>{img.fileName}</Text>
                                <br />
                                <Text type="secondary" style={{ fontSize: 12 }}>{formatDate(img.createdAt)}</Text>
                              </div>

                              <Button
                                type="primary"
                                icon={isAnalyzing ? <Spin size="small" /> : <ExperimentOutlined />}
                                size="small"
                                block
                                style={{ marginTop: 8 }}
                                onClick={() => handleAnalyze(img.id)}
                                loading={isAnalyzing}
                              >
                                {isAnalyzing ? 'Анализ...' : 'AI Анализ'}
                              </Button>

                              {imgAnalyses.length > 0 && (
                                <div style={{ marginTop: 8 }}>
                                  {imgAnalyses.map((a) => (
                                    <Tag
                                      key={a.id}
                                      color={a.overallClassification === 'normal' ? 'green' : 'red'}
                                      style={{ cursor: 'pointer', marginBottom: 4 }}
                                      onClick={() => setSelectedAnalysis(a)}
                                    >
                                      {a.overallClassification === 'normal' ? 'Норма' : 'Патология'}
                                    </Tag>
                                  ))}
                                </div>
                              )}
                            </Card>
                          </Col>
                        )
                      })}
                    </Row>
                  ) : (
                    <Empty
                      description="Рентгеновские снимки не загружены"
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                    />
                  )}
                </Space>
              </Card>
            ),
          },
          {
            key: 'analysis',
            label: (
              <span>
                <ExperimentOutlined /> Результаты анализов
              </span>
            ),
            children: (
              <Card className="medical-card" bordered={false}>
                {analyses.length > 0 ? (
                  <Space direction="vertical" size={8} style={{ width: '100%' }}>
                    {analyses.map((analysis) => (
                      <AnalysisCard
                        key={analysis.id}
                        analysis={analysis}
                        onClick={() => setSelectedAnalysis(analysis)}
                      />
                    ))}
                  </Space>
                ) : (
                  <Empty
                    description="Нет результатов AI-анализа"
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                  >
                    <Text type="secondary">
                      Загрузите рентгеновские снимки и нажмите "AI Анализ" для запуска
                    </Text>
                  </Empty>
                )}
              </Card>
            ),
          },
        ]}
      />

      {/* Analysis detail modal */}
      <Modal
        open={!!selectedAnalysis}
        onCancel={() => setSelectedAnalysis(null)}
        footer={null}
        width={900}
        title={
          selectedAnalysis && (
            <Space>
              <Text strong>Результат анализа</Text>
              <Tag color="blue">
                {selectedAnalysis.imageType === 'chest' ? 'Грудная клетка' : 'Кости'}
              </Tag>
              <Tag color={selectedAnalysis.overallClassification === 'normal' ? 'green' : 'red'}>
                {selectedAnalysis.overallClassification === 'normal' ? 'Норма' : 'Патология'}
              </Tag>
            </Space>
          )
        }
      >
        {selectedAnalysis && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <XRayViewer
              imageUrl={uploadApi.getImageUrl(selectedAnalysis.imageId)}
              heatmapUrl={
                selectedAnalysis.heatmapPath
                  ? analysisApi.getHeatmapUrl(selectedAnalysis.id)
                  : undefined
              }
            />

            {selectedAnalysis.imageType === 'chest' && selectedAnalysis.classifications.length > 0 && (
              <Card size="small" title="Confidence по классам (14 патологий)">
                <ConfidenceChart classifications={selectedAnalysis.classifications} />
              </Card>
            )}

            {selectedAnalysis.imageType === 'bone' && (
              <Card size="small" title="Результат анализа костей">
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="Классификация">
                    <Tag color={selectedAnalysis.overallClassification === 'normal' ? 'green' : 'red'}>
                      {selectedAnalysis.overallClassification === 'normal' ? 'Норма' : 'Патология'}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="Время обработки">
                    {(selectedAnalysis.processingTimeMs / 1000).toFixed(1)} сек
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            )}

            {selectedAnalysis.findings.length > 0 && (
              <Card size="small" title="Обнаруженные патологии">
                <Space direction="vertical" size={8} style={{ width: '100%' }}>
                  {selectedAnalysis.findings.map((finding) => (
                    <Card
                      key={finding.id}
                      size="small"
                      style={{ borderLeft: `3px solid ${SEVERITY_COLORS[finding.severity]}` }}
                    >
                      <Space direction="vertical" size={2}>
                        <Space>
                          <Text strong>{finding.typeRu}</Text>
                          <Tag
                            color={
                              finding.severity === 'high'
                                ? 'red'
                                : finding.severity === 'medium'
                                  ? 'orange'
                                  : 'green'
                            }
                          >
                            {finding.severity === 'high'
                              ? 'Высокая'
                              : finding.severity === 'medium'
                                ? 'Средняя'
                                : 'Низкая'}
                          </Tag>
                          <Text type="secondary">{(finding.confidence * 100).toFixed(1)}%</Text>
                        </Space>
                        <Text type="secondary" style={{ fontSize: 13 }}>{finding.description}</Text>
                      </Space>
                    </Card>
                  ))}
                </Space>
              </Card>
            )}
          </Space>
        )}
      </Modal>
    </div>
  )
}
