import { useMemo, useState } from 'react'
import { Card, Col, List, Row, Space, Tag, Typography, Image, Button } from 'antd'
import { ArrowRightOutlined } from '@ant-design/icons'
// TODO: переключить на реальные данные из API (отдельный этап)
const mockStudies: any[] = []
const mockAnalysisResults: any[] = []
const mockPatients: any[] = []
import { formatConfidence, formatDateTime } from '@/utils/formatters'
import { CLASSIFICATION_LABELS, SEVERITY_COLORS, SEVERITY_LABELS } from '@/utils/constants'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/utils/constants'

const { Title, Text } = Typography

export const ReportsPatientsPage = () => {
  const navigate = useNavigate()

  const patientReports = useMemo(
    () =>
      mockStudies
        .map((study) => {
          const analysis = mockAnalysisResults.find((item) => item.studyId === study.id)
          const patient = mockPatients.find((p) => p.id === study.patientId)
          return analysis
            ? {
                id: study.id,
                patientId: study.patientId,
                patientName: patient?.fullName ?? 'Пациент',
                description: study.description || study.bodyPart,
                createdAt: study.studyDate,
                classification: analysis.classification,
                confidence: analysis.confidence,
                thumbnailUrl: study.thumbnailUrl,
                imageUrl: study.imageUrl,
                findings: analysis.findings,
              }
            : null
        })
        .filter(Boolean),
    []
  )

  const [selectedPatientReportId, setSelectedPatientReportId] = useState(
    (patientReports[0] as any)?.id
  )
  const selectedPatientReport =
    patientReports.find((p: any) => p?.id === selectedPatientReportId) || patientReports[0]

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={3} className="page-title">
          Отчеты по пациентам
        </Title>
        <Text className="page-subtitle">История снимков с классификацией и находками</Text>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card className="medical-card" title="Снимки и заключения" bordered={false}>
            <List
              itemLayout="horizontal"
              dataSource={patientReports}
              renderItem={(report: any) => (
                <List.Item
                  key={report.id}
                  className="medical-card-clickable"
                  onClick={() => setSelectedPatientReportId(report.id)}
                  style={{
                    background: report.id === selectedPatientReportId ? '#f0f5ff' : 'transparent',
                    borderRadius: 8,
                    padding: 12,
                  }}
                >
                  <List.Item.Meta
                    avatar={
                      report.thumbnailUrl ? (
                        <Image
                          width={72}
                          src={report.thumbnailUrl}
                          alt="thumb"
                          preview={false}
                          style={{ borderRadius: 8 }}
                        />
                      ) : undefined
                    }
                    title={
                      <Space size={8}>
                        <Text strong>{report.patientName}</Text>
                        <Tag color={report.classification === 'normal' ? 'green' : 'red'}>
                          {CLASSIFICATION_LABELS[report.classification]}
                        </Tag>
                      </Space>
                    }
                    description={
                      <Space direction="vertical" size={4}>
                        <Text type="secondary">{report.description}</Text>
                        <Text type="secondary">{formatDateTime(report.createdAt)}</Text>
                        <Text type="secondary">
                          Уверенность: {formatConfidence(report.confidence)}
                        </Text>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        <Col xs={24} lg={14}>
          <Card
            className="medical-card"
            title="Детали отчета по снимку"
            bordered={false}
            extra={
              <Button
                type="link"
                icon={<ArrowRightOutlined />}
                onClick={() =>
                  selectedPatientReport &&
                  navigate(`${ROUTES.PATIENTS}/${selectedPatientReport.patientId}`)
                }
              >
                Открыть карточку пациента
              </Button>
            }
          >
            {selectedPatientReport ? (
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <Space align="center" size={12}>
                  <Text strong>{selectedPatientReport.patientName}</Text>
                  <Tag color={selectedPatientReport.classification === 'normal' ? 'green' : 'red'}>
                    {CLASSIFICATION_LABELS[selectedPatientReport.classification]}
                  </Tag>
                  <Tag>Уверенность {formatConfidence(selectedPatientReport.confidence)}</Tag>
                </Space>

                {selectedPatientReport.imageUrl && (
                  <Image
                    src={selectedPatientReport.imageUrl}
                    alt="X-Ray"
                    style={{ borderRadius: 10, maxHeight: 360, objectFit: 'contain' }}
                  />
                )}

                <Text type="secondary">{selectedPatientReport.description}</Text>

                <div>
                  <Text strong>Находки</Text>
                  <Space direction="vertical" size={8} style={{ marginTop: 8 }}>
                    {selectedPatientReport.findings.length === 0 ? (
                      <Text type="secondary">Нет находок</Text>
                    ) : (
                      selectedPatientReport.findings.map((finding: any) => (
                        <Card key={finding.id} size="small" className="medical-card">
                          <Space direction="vertical" size={4}>
                            <Space>
                              <Text strong>{finding.type}</Text>
                              <Tag color={SEVERITY_COLORS[finding.severity]}>
                                {SEVERITY_LABELS[finding.severity]}
                              </Tag>
                            </Space>
                            <Text type="secondary">{finding.location}</Text>
                            <Text>{finding.description}</Text>
                          </Space>
                        </Card>
                      ))
                    )}
                  </Space>
                </div>
              </Space>
            ) : (
              <Text type="secondary">Выберите снимок слева</Text>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  )
}

