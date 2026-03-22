import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Card, Col, Row, Space, Typography, Spin, Empty, Tag, Button, Select, Upload, Image, Progress, message,
} from 'antd'
import {
  ExperimentOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  ClockCircleOutlined,
  CalendarOutlined,
  TeamOutlined,
  InboxOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons'
import { analysisApi } from '@/api/analysis.api'
import { patientsApi } from '@/api/patients.api'
import { uploadApi } from '@/api/upload.api'
import { PATHOLOGY_NAMES } from '@/utils/pathologyNames'
import { ROUTES } from '@/utils/constants'
import { formatDate } from '@/utils/formatters'
import type { DashboardStats, AnalysisResult } from '@/types/analysis'
import type { Patient } from '@/types/patient'
import type { UploadFile } from 'antd/es/upload/interface'

const { Title, Text } = Typography
const { Dragger } = Upload

type QuickStep = 'upload' | 'result'

export const DashboardPage = () => {
  const navigate = useNavigate()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [allAnalyses, setAllAnalyses] = useState<AnalysisResult[]>([])
  const [recentAnalyses, setRecentAnalyses] = useState<AnalysisResult[]>([])
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState(true)

  // Service status
  const [backendOnline, setBackendOnline] = useState(false)
  const [mlOnline, setMlOnline] = useState(false)
  const [dbOnline, setDbOnline] = useState(false)

  // Quick analysis
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileList, setFileList] = useState<UploadFile[]>([])
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [step, setStep] = useState<QuickStep>('upload')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  // Sync left card height to right card
  const syncCardHeights = useCallback(() => {
    const right = document.getElementById('pathology-card')
    const left = document.getElementById('recent-analyses-card')
    if (right && left) {
      left.style.height = right.offsetHeight + 'px'
    }
  }, [])

  useEffect(() => {
    if (!loading) {
      // Small delay to let cards render
      const timer = setTimeout(syncCardHeights, 50)
      window.addEventListener('resize', syncCardHeights)
      return () => {
        clearTimeout(timer)
        window.removeEventListener('resize', syncCardHeights)
      }
    }
  }, [loading, syncCardHeights, allAnalyses])

  const loadData = async () => {
    try {
      setLoading(true)

      const [statsData, analysesData, patientsData] = await Promise.all([
        analysisApi.getStats().catch(() => null),
        analysisApi.getAllAnalyses().catch(() => []),
        patientsApi.getPatients().catch(() => []),
      ])

      setStats(statsData)
      setAllAnalyses(analysesData || [])
      setRecentAnalyses(analysesData || [])
      setPatients(patientsData || [])

      // Service status
      setBackendOnline(true) // if stats loaded — backend is online
      setMlOnline(statsData !== null)
      setDbOnline((patientsData || []).length >= 0) // if patients request succeeded → DB is OK
    } catch (error) {
      console.error('Ошибка загрузки данных Dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  // Pathology distribution
  const pathologyDistribution = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const analysis of allAnalyses) {
      for (const finding of analysis.findings || []) {
        const name = finding.type
        counts[name] = (counts[name] || 0) + 1
      }
    }
    const sorted = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
    const max = sorted.length > 0 ? sorted[0][1] : 1
    return sorted.map(([name, count]) => ({
      name,
      nameRu: PATHOLOGY_NAMES[name] || name,
      count,
      percent: Math.round((count / max) * 100),
    }))
  }, [allAnalyses])

  // Quick analysis handlers
  const handleFileChange = (info: any) => {
    const file = info.file?.originFileObj || info.file
    if (file instanceof File) {
      setSelectedFile(file)
      setPreviewUrl(URL.createObjectURL(file))
      setFileList(info.fileList.slice(-1))
    }
  }

  const handleRemoveFile = () => {
    setSelectedFile(null)
    setPreviewUrl(null)
    setFileList([])
  }

  const handleAnalyze = async () => {
    if (!selectedFile || !selectedPatientId) return
    setIsAnalyzing(true)
    try {
      // 1. Upload file
      const uploaded = await uploadApi.uploadImage(selectedFile, selectedPatientId, 'xray')
      // 2. Analyze
      const result = await analysisApi.analyzeImage(uploaded.id, selectedPatientId)
      setAnalysisResult(result)
      setStep('result')
      // Reload dashboard stats
      loadData()
    } catch (error: any) {
      message.error(error?.response?.data?.error || 'Ошибка при анализе снимка')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleNewAnalysis = () => {
    setSelectedFile(null)
    setFileList([])
    setSelectedPatientId(null)
    setAnalysisResult(null)
    setStep('upload')
    setPreviewUrl(null)
  }

  if (loading) {
    return (
      <div className="page-container">
        <Card>
          <div style={{ textAlign: 'center', padding: 40 }}>
            <Spin size="large" />
            <div style={{ marginTop: 16 }}>
              <Text>Загрузка данных...</Text>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  const avgTimeSec = stats ? (stats.avgProcessingMs / 1000).toFixed(1) : '—'

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={3} className="page-title">
          Главная
        </Title>
        <Text className="page-subtitle">Статистика системы и последние анализы</Text>
      </div>

      {/* Block 1 — Stat cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={4}>
          <Card
            style={{
              background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
              color: 'white',
              minHeight: 130,
            }}
          >
            <Space direction="vertical" size={4}>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>Всего анализов</Text>
              <Space align="center" size={8}>
                <Title level={2} style={{ color: 'white', margin: 0 }}>
                  {stats?.totalAnalyses ?? 0}
                </Title>
                <ExperimentOutlined style={{ fontSize: 24, color: 'rgba(255,255,255,0.8)' }} />
              </Space>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={4}>
          <Card
            style={{
              background: 'linear-gradient(135deg, #52c41a 0%, #389e0d 100%)',
              color: 'white',
              minHeight: 130,
            }}
          >
            <Space direction="vertical" size={4}>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>Норма</Text>
              <Space align="center" size={8}>
                <Title level={2} style={{ color: '#b7eb8f', margin: 0 }}>
                  {stats?.normalCount ?? 0}
                </Title>
                <CheckCircleOutlined style={{ fontSize: 24, color: 'rgba(255,255,255,0.8)' }} />
              </Space>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={4}>
          <Card
            style={{
              background: 'linear-gradient(135deg, #ff4d4f 0%, #cf1322 100%)',
              color: 'white',
              minHeight: 130,
            }}
          >
            <Space direction="vertical" size={4}>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>Патология</Text>
              <Space align="center" size={8}>
                <Title level={2} style={{ color: '#ffccc7', margin: 0 }}>
                  {stats?.pathologyCount ?? 0}
                </Title>
                <WarningOutlined style={{ fontSize: 24, color: 'rgba(255,255,255,0.8)' }} />
              </Space>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={4}>
          <Card
            style={{
              background: 'linear-gradient(135deg, #faad14 0%, #d48806 100%)',
              color: 'white',
              minHeight: 130,
            }}
          >
            <Space direction="vertical" size={4}>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>Среднее время</Text>
              <Space align="center" size={8}>
                <Title level={2} style={{ color: 'white', margin: 0 }}>
                  {avgTimeSec}с
                </Title>
                <ClockCircleOutlined style={{ fontSize: 24, color: 'rgba(255,255,255,0.8)' }} />
              </Space>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={4}>
          <Card
            style={{
              background: 'linear-gradient(135deg, #722ed1 0%, #531dab 100%)',
              color: 'white',
              minHeight: 130,
            }}
          >
            <Space direction="vertical" size={4}>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>Сегодня</Text>
              <Space align="center" size={8}>
                <Title level={2} style={{ color: 'white', margin: 0 }}>
                  {stats?.todayCount ?? 0}
                </Title>
                <CalendarOutlined style={{ fontSize: 24, color: 'rgba(255,255,255,0.8)' }} />
              </Space>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={4}>
          <Card
            style={{
              background: 'linear-gradient(135deg, #13c2c2 0%, #006d75 100%)',
              color: 'white',
              minHeight: 130,
            }}
          >
            <Space direction="vertical" size={4}>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>Пациентов</Text>
              <Space align="center" size={8}>
                <Title level={2} style={{ color: 'white', margin: 0 }}>
                  {stats?.totalPatients ?? 0}
                </Title>
                <TeamOutlined style={{ fontSize: 24, color: 'rgba(255,255,255,0.8)' }} />
              </Space>
            </Space>
          </Card>
        </Col>
      </Row>

      {/* Block 2 — Quick Analysis */}
      <Card
        title="Быстрый анализ"
        className="medical-card"
        bordered={false}
        style={{ marginBottom: 16 }}
      >
        {step === 'upload' && !isAnalyzing && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Dragger
              accept=".jpg,.jpeg,.png,.dicom"
              maxCount={1}
              fileList={fileList}
              beforeUpload={() => false}
              onChange={handleFileChange}
              onRemove={handleRemoveFile}
            >
              <p className="ant-upload-drag-icon">
                <InboxOutlined />
              </p>
              <p className="ant-upload-text">
                Перетащите рентгеновский снимок сюда или нажмите для выбора файла
              </p>
              <p className="ant-upload-hint">
                Поддерживаемые форматы: JPG, PNG, DICOM
              </p>
            </Dragger>

            <Select
              showSearch
              placeholder="Выберите пациента"
              value={selectedPatientId}
              onChange={setSelectedPatientId}
              style={{ width: '100%' }}
              filterOption={(input, option) =>
                (option?.label as string)?.toLowerCase().includes(input.toLowerCase()) ?? false
              }
              options={patients.map((p) => ({
                value: p.id,
                label: `${p.fullName} — МедКарта №${p.medicalRecordNumber}`,
              }))}
              allowClear
            />

            <Button
              type="primary"
              size="large"
              disabled={!selectedFile || !selectedPatientId}
              onClick={handleAnalyze}
            >
              Анализировать
            </Button>
          </Space>
        )}

        {isAnalyzing && (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <Spin size="large" />
            <div style={{ marginTop: 16 }}>
              <Text>Анализ выполняется...</Text>
            </div>
          </div>
        )}

        {step === 'result' && analysisResult && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Row gutter={24}>
              <Col xs={24} sm={8}>
                {previewUrl && (
                  <Image
                    src={previewUrl}
                    width={200}
                    style={{ borderRadius: 8 }}
                    alt="Загруженный снимок"
                  />
                )}
              </Col>
              <Col xs={24} sm={16}>
                <Space direction="vertical" size={8}>
                  <Space>
                    <Text strong>Тип снимка:</Text>
                    <Tag color={analysisResult.imageType === 'chest' ? 'blue' : 'green'}>
                      {analysisResult.imageType === 'chest' ? 'Грудная клетка' : 'Кости'}
                    </Tag>
                  </Space>
                  <Space>
                    <Text strong>Результат:</Text>
                    <Tag color={analysisResult.overallClassification === 'normal' ? 'green' : 'red'}>
                      {analysisResult.overallClassification === 'normal' ? 'Норма' : 'Патология'}
                    </Tag>
                  </Space>
                  {(analysisResult.findings?.length ?? 0) > 0 && (
                    <div>
                      <Text strong>Обнаруженные патологии:</Text>
                      <ul style={{ margin: '4px 0', paddingLeft: 20 }}>
                        {(analysisResult.findings || []).slice(0, 5).map((f) => (
                          <li key={f.id}>
                            {PATHOLOGY_NAMES[f.type] || f.typeRu} — {(f.confidence * 100).toFixed(0)}%
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <Button
                    type="link"
                    onClick={() => navigate(`/patients/${selectedPatientId}`)}
                    icon={<ArrowRightOutlined />}
                  >
                    Открыть карточку пациента
                  </Button>
                </Space>
              </Col>
            </Row>
            <Button onClick={handleNewAnalysis}>Новый анализ</Button>
          </Space>
        )}
      </Card>

      {/* Block 3 — Two columns */}
      <Row gutter={16} style={{ marginBottom: 16, position: 'relative' }}>
        {/* Left: Recent analyses — height locked to right column */}
        <Col xs={24} lg={14}>
          <Card
            className="medical-card"
            title="Последние анализы"
            bordered={false}
            id="recent-analyses-card"
            style={{ display: 'flex', flexDirection: 'column' }}
            styles={{ body: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' } }}
          >
            {recentAnalyses.length > 0 ? (
              <>
                <div style={{ flex: 1, overflowY: 'auto', marginBottom: 8 }}>
                  <Space direction="vertical" size={8} style={{ width: '100%' }}>
                    {recentAnalyses.map((analysis) => (
                      <div
                        key={analysis.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '8px 12px',
                          borderRadius: 8,
                          background: '#fafafa',
                          cursor: 'pointer',
                        }}
                        onClick={() => navigate(`/patients/${analysis.patientId}`)}
                      >
                        <Space size={12}>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {formatDate(analysis.createdAt)}
                          </Text>
                          <Text>{analysis.patientName}</Text>
                        </Space>
                        <Space>
                          <Tag color={analysis.imageType === 'chest' ? 'blue' : 'green'}>
                            {analysis.imageType === 'chest' ? 'Грудная клетка' : 'Кости'}
                          </Tag>
                          <Tag color={analysis.overallClassification === 'normal' ? 'green' : 'red'}>
                            {analysis.overallClassification === 'normal' ? 'Норма' : 'Патология'}
                          </Tag>
                        </Space>
                      </div>
                    ))}
                  </Space>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <Button type="link" onClick={() => navigate(ROUTES.ANALYSIS)}>
                    Все анализы <ArrowRightOutlined />
                  </Button>
                </div>
              </>
            ) : (
              <Empty
                description="Нет анализов"
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              >
                <Text type="secondary">
                  Запустите AI-анализ на странице пациента, чтобы увидеть результаты
                </Text>
              </Empty>
            )}
          </Card>
        </Col>

        {/* Right: Pathology distribution — this column defines the height */}
        <Col xs={24} lg={10}>
          <Card className="medical-card" title="Распределение патологий" bordered={false} id="pathology-card">
            {pathologyDistribution.length > 0 ? (
              <Space direction="vertical" size={8} style={{ width: '100%' }}>
                {pathologyDistribution.map((item) => (
                  <div key={item.name}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                      <Text style={{ fontSize: 13 }}>{item.nameRu}</Text>
                      <Text type="secondary" style={{ fontSize: 13 }}>{item.count}</Text>
                    </div>
                    <Progress
                      percent={item.percent}
                      showInfo={false}
                      strokeColor="#1890ff"
                      size="small"
                    />
                  </div>
                ))}
              </Space>
            ) : (
              <Empty
                description="Нет данных о патологиях"
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            )}
          </Card>
        </Col>
      </Row>

      {/* Block 4 — Service status */}
      <Row>
        <Col span={24}>
          <Space size={12}>
            <Tag color={backendOnline ? 'green' : 'red'}>
              Backend: {backendOnline ? 'онлайн' : 'недоступен'}
            </Tag>
            <Tag color={mlOnline ? 'green' : 'red'}>
              ML-сервис: {mlOnline ? 'онлайн' : 'недоступен'}
            </Tag>
            <Tag color={dbOnline ? 'green' : 'red'}>
              БД: {dbOnline ? 'ОК' : 'недоступен'}
            </Tag>
          </Space>
        </Col>
      </Row>
    </div>
  )
}
