import { useNavigate } from 'react-router-dom'
import { Card, Image, List, Space, Tag, Typography } from 'antd'
import { mockAnalysisResults, mockPatients, mockStudies } from '@/utils/mockData'
import { CLASSIFICATION_LABELS, ROUTES } from '@/utils/constants'
import { formatConfidence, formatDateTime } from '@/utils/formatters'

const { Title, Text } = Typography

export const AnalysisPage = () => {
  const navigate = useNavigate()
  const studiesWithAnalysis = mockStudies.map((study) => {
    const analysis = mockAnalysisResults.find((result) => result.studyId === study.id)
    const patient = mockPatients.find((p) => p.id === study.patientId)
    return {
      ...study,
      analysis,
      patientName: patient?.fullName ?? 'Пациент',
      patientId: study.patientId,
    }
  })

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={3} className="page-title">
          Анализ снимков
        </Title>
        <Text className="page-subtitle">Последние исследования с итоговой классификацией</Text>
      </div>

      <Card className="medical-card" bordered={false} title="Последние исследования">
        <List
          itemLayout="horizontal"
          dataSource={studiesWithAnalysis}
          renderItem={(study) => (
            <List.Item
              className="medical-card-clickable"
              style={{ padding: 12 }}
              onClick={() => navigate(`${ROUTES.PATIENTS}/${study.patientId}`)}
            >
              <List.Item.Meta
                avatar={
                  study.thumbnailUrl ? (
                    <Image
                      width={80}
                      src={study.thumbnailUrl}
                      alt="thumb"
                      preview={false}
                      style={{ borderRadius: 10 }}
                    />
                  ) : undefined
                }
                title={
                  <Space size={8}>
                    <Text strong>{study.patientName}</Text>
                    {study.analysis && (
                      <Tag color={study.analysis.classification === 'normal' ? 'green' : 'red'}>
                        {CLASSIFICATION_LABELS[study.analysis.classification]}
                      </Tag>
                    )}
                  </Space>
                }
                description={
                  <Space direction="vertical" size={4}>
                    <Text type="secondary">{study.description || study.bodyPart}</Text>
                    <Text type="secondary">{formatDateTime(study.studyDate)}</Text>
                    {study.analysis && (
                      <Text type="secondary">
                        Уверенность: {formatConfidence(study.analysis.confidence)}
                      </Text>
                    )}
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      </Card>
    </div>
  )
}
