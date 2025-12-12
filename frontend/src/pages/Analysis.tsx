import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, Image, List, Space, Tag, Typography, Empty, Spin, Row, Col } from 'antd'
import { ROUTES } from '@/utils/constants'
import { formatDate } from '@/utils/formatters'
import { patientsApi } from '@/api/patients.api'
import { uploadApi, MedicalImage } from '@/api/upload.api'
import { Patient } from '@/types/patient'

const { Title, Text } = Typography

// Расширенные демо-классификации для разных типов патологий
const demoClassifications = [
  {
    label: 'Норма',
    color: 'green',
    confidence: 96,
    findings: 'Патологических изменений не выявлено',
    recommendation: 'Продолжить плановое наблюдение'
  },
  {
    label: 'Пневмония',
    color: 'red',
    confidence: 89,
    findings: 'Инфильтративные изменения в нижней доле правого легкого',
    recommendation: 'Требуется консультация пульмонолога, назначение антибактериальной терапии'
  },
  {
    label: 'Норма',
    color: 'green',
    confidence: 94,
    findings: 'Костные структуры без патологии',
    recommendation: 'Рекомендовано динамическое наблюдение'
  },
  {
    label: 'Перелом',
    color: 'orange',
    confidence: 92,
    findings: 'Линейный перелом диафиза, без смещения',
    recommendation: 'Иммобилизация, консультация травматолога'
  },
  {
    label: 'Артроз',
    color: 'orange',
    confidence: 87,
    findings: 'Признаки деформирующего артроза 2 степени',
    recommendation: 'Консультация ревматолога, физиотерапия'
  },
  {
    label: 'Норма',
    color: 'green',
    confidence: 98,
    findings: 'Легочные поля без очаговых и инфильтративных изменений',
    recommendation: 'Патологии не выявлено'
  },
  {
    label: 'Туберкулез (подозрение)',
    color: 'red',
    confidence: 73,
    findings: 'Очаговые тени в верхних долях обоих легких',
    recommendation: 'СРОЧНО: Консультация фтизиатра, дополнительные анализы'
  },
  {
    label: 'Остеопороз',
    color: 'orange',
    confidence: 84,
    findings: 'Снижение плотности костной ткани',
    recommendation: 'Денситометрия, консультация эндокринолога'
  },
  {
    label: 'Норма',
    color: 'green',
    confidence: 95,
    findings: 'Анатомические структуры в пределах нормы',
    recommendation: 'Повторное исследование через 12 месяцев'
  },
]

interface StudyWithAnalysis {
  id: string
  patientId: string
  patientName: string
  image: MedicalImage
  classification: typeof demoClassifications[number]
}

export const AnalysisPage = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [studies, setStudies] = useState<StudyWithAnalysis[]>([])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      console.log('[Analysis] Начало загрузки данных...')

      // Загружаем всех пациентов
      const patients = await patientsApi.getPatients()
      console.log('[Analysis] Загружено пациентов:', patients.length)

      // Для каждого пациента загружаем изображения
      const allStudies: StudyWithAnalysis[] = []

      for (const patient of patients) {
        try {
          const images = await uploadApi.getPatientImages(patient.id)
          console.log(`[Analysis] Пациент ${patient.fullName}: загружено ${images.length} изображений`)

          // Добавляем каждое изображение как отдельное исследование
          images.forEach((image, index) => {
            const classificationIndex = (allStudies.length + index) % demoClassifications.length
            allStudies.push({
              id: image.id,
              patientId: patient.id,
              patientName: patient.fullName,
              image,
              classification: demoClassifications[classificationIndex],
            })
          })
        } catch (error) {
          console.error(`Ошибка загрузки изображений для пациента ${patient.id}:`, error)
        }
      }

      // Сортируем по дате создания (новые сначала)
      allStudies.sort((a, b) =>
        new Date(b.image.createdAt).getTime() - new Date(a.image.createdAt).getTime()
      )

      console.log('[Analysis] Всего исследований:', allStudies.length)
      setStudies(allStudies)
    } catch (error) {
      console.error('Ошибка загрузки данных:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="page-container">
        <Card>
          <div style={{ textAlign: 'center', padding: 40 }}>
            <Spin size="large" />
            <div style={{ marginTop: 16 }}>
              <Text>Загрузка исследований...</Text>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  // Подсчет статистики
  const stats = {
    total: studies.length,
    normal: studies.filter(s => s.classification.color === 'green').length,
    warning: studies.filter(s => s.classification.color === 'orange').length,
    critical: studies.filter(s => s.classification.color === 'red').length,
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={3} className="page-title">
          Анализ снимков
        </Title>
        <Text className="page-subtitle">Последние исследования с итоговой классификацией</Text>
      </div>

      {/* Статистика */}
      {studies.length > 0 && (
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={6}>
            <Card size="small" style={{ background: '#f6ffed', border: '1px solid #b7eb8f' }}>
              <div style={{ textAlign: 'center' }}>
                <Text type="secondary" style={{ fontSize: 12 }}>✅ Норма</Text>
                <div style={{ fontSize: 24, fontWeight: 'bold', color: '#52c41a' }}>{stats.normal}</div>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card size="small" style={{ background: '#fff7e6', border: '1px solid #ffd591' }}>
              <div style={{ textAlign: 'center' }}>
                <Text type="secondary" style={{ fontSize: 12 }}>⚠️ Требует внимания</Text>
                <div style={{ fontSize: 24, fontWeight: 'bold', color: '#faad14' }}>{stats.warning}</div>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card size="small" style={{ background: '#fff1f0', border: '1px solid #ffccc7' }}>
              <div style={{ textAlign: 'center' }}>
                <Text type="secondary" style={{ fontSize: 12 }}>🚨 Критично</Text>
                <div style={{ fontSize: 24, fontWeight: 'bold', color: '#ff4d4f' }}>{stats.critical}</div>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card size="small" style={{ background: '#f0f5ff', border: '1px solid #adc6ff' }}>
              <div style={{ textAlign: 'center' }}>
                <Text type="secondary" style={{ fontSize: 12 }}>📊 Всего</Text>
                <div style={{ fontSize: 24, fontWeight: 'bold', color: '#1890ff' }}>{stats.total}</div>
              </div>
            </Card>
          </Col>
        </Row>
      )}

      <Card className="medical-card" bordered={false} title="Результаты AI-анализа">
        {studies.length > 0 ? (
          <List
            itemLayout="horizontal"
            dataSource={studies}
            renderItem={(study) => (
              <List.Item
                className="medical-card-clickable"
                style={{ padding: 12, cursor: 'pointer' }}
                onClick={() => navigate(`${ROUTES.PATIENTS}/${study.patientId}`)}
              >
                <List.Item.Meta
                  avatar={
                    <Image
                      width={100}
                      height={100}
                      src={uploadApi.getImageUrl(study.image.id)}
                      alt={study.image.fileName}
                      preview={false}
                      style={{ borderRadius: 8, objectFit: 'cover' }}
                    />
                  }
                  title={
                    <Space size={8}>
                      <Text strong>{study.patientName}</Text>
                      <Tag color={study.classification.color}>
                        {study.classification.label}
                      </Tag>
                    </Space>
                  }
                  description={
                    <Space direction="vertical" size={8} style={{ width: '100%', maxWidth: 600 }}>
                      <div>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          📅 {formatDate(study.image.createdAt)} •
                          💾 {(study.image.fileSize / 1024 / 1024).toFixed(2)} МБ •
                          🎯 Уверенность: {study.classification.confidence}%
                        </Text>
                      </div>

                      <div style={{
                        background: '#f6f9fc',
                        padding: '8px 12px',
                        borderRadius: 6,
                        borderLeft: `3px solid ${study.classification.color === 'green' ? '#52c41a' : study.classification.color === 'red' ? '#ff4d4f' : '#faad14'}`
                      }}>
                        <Text strong style={{ fontSize: 13 }}>🔍 Выявлено:</Text>
                        <br />
                        <Text style={{ fontSize: 12 }}>{study.classification.findings}</Text>
                      </div>

                      <div style={{
                        background: study.classification.color === 'red' ? '#fff1f0' : '#f0f5ff',
                        padding: '8px 12px',
                        borderRadius: 6,
                        border: `1px solid ${study.classification.color === 'red' ? '#ffccc7' : '#d6e4ff'}`
                      }}>
                        <Text strong style={{ fontSize: 13 }}>💡 Рекомендации:</Text>
                        <br />
                        <Text style={{ fontSize: 12 }}>{study.classification.recommendation}</Text>
                      </div>
                    </Space>
                  }
                />
              </List.Item>
            )}
          />
        ) : (
          <Empty
            description="Нет загруженных исследований"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          >
            <Text type="secondary">
              Загрузите рентгеновские снимки на странице пациентов,
              чтобы увидеть AI-анализ
            </Text>
          </Empty>
        )}
      </Card>

      {studies.length > 0 && (
        <Card
          className="medical-card"
          bordered={false}
          style={{ marginTop: 16, background: '#fff7e6' }}
        >
          <Space direction="vertical" size={8}>
            <Text strong style={{ fontSize: 14 }}>
              ⚠️ Демонстрационный режим
            </Text>
            <Text type="secondary" style={{ fontSize: 12 }}>
              Классификация и уверенность AI являются демонстрационными данными.
              Реальный AI-анализ медицинских изображений находится в разработке.
              Все медицинские заключения должны быть подтверждены врачом-специалистом.
            </Text>
          </Space>
        </Card>
      )}
    </div>
  )
}
