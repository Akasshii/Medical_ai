import { Card, Col, List, Row, Space, Tag, Typography } from 'antd'
import { useState } from 'react'
import { LineChartOutlined, ThunderboltOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { mockPatients, mockStudies, mockDashboardStats, mockAnalysisResults, mockSystemLoad } from '@/utils/mockData'
import { formatDateTime, formatConfidence } from '@/utils/formatters'
import { STUDY_STATUS_LABELS } from '@/utils/constants'

const { Title, Text } = Typography

export const DashboardPage = () => {
  const recentStudies = mockStudies.slice(0, 5)
  const patientReports = mockAnalysisResults.map((analysis) => {
    const study = mockStudies.find((s) => s.id === analysis.studyId)
    const patient = study ? mockPatients.find((p) => p.id === study.patientId) : null
    return {
      id: analysis.id,
      patientName: patient?.fullName ?? 'Пациент',
      description: study?.description || study?.bodyPart,
      classification: analysis.classification,
      confidence: analysis.confidence,
      createdAt: analysis.createdAt,
      imageUrl: study?.imageUrl,
    }
  })
  const [selectedPatientReportId, setSelectedPatientReportId] = useState(patientReports[0]?.id)
  const selectedPatientReport = patientReports.find((p) => p.id === selectedPatientReportId) || patientReports[0]

  const getPatientName = (patientId: string) => mockPatients.find((p) => p.id === patientId)?.fullName || 'Пациент'

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={3} className="page-title">
          Главная
        </Title>
        <Text className="page-subtitle">Показатели системы и последние исследования</Text>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={8}>
          <Card
            style={{
              background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
              color: 'white',
              minHeight: 150,
              display: 'flex',
            }}
            bodyStyle={{ width: '100%' }}
          >
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <Text style={{ color: 'rgba(255,255,255,0.85)' }}>Точность модели</Text>
              <Space align="center" size={8}>
                <Title level={2} style={{ color: 'white', margin: 0 }}>
                  {(mockDashboardStats.aiAccuracy * 100).toFixed(1)}%
                </Title>
                <LineChartOutlined style={{ fontSize: 28, color: 'rgba(255,255,255,0.8)' }} />
              </Space>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <Card
            style={{
              background: 'linear-gradient(135deg, #52c41a 0%, #389e0d 100%)',
              color: 'white',
              minHeight: 150,
              display: 'flex',
            }}
            bodyStyle={{ width: '100%' }}
          >
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <Text style={{ color: 'rgba(255,255,255,0.85)' }}>Поставлено диагнозов</Text>
              <Space align="center" size={8}>
                <Title level={2} style={{ color: 'white', margin: 0 }}>
                  {mockDashboardStats.diagnosesTotal}
                </Title>
                <CheckCircleOutlined style={{ fontSize: 28, color: 'rgba(255,255,255,0.8)' }} />
              </Space>
              <Text style={{ color: 'rgba(255,255,255,0.85)' }}>Сегодня: {mockDashboardStats.diagnosesToday}</Text>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <Card
            style={{
              background: 'linear-gradient(135deg, #faad14 0%, #d48806 100%)',
              color: 'white',
              minHeight: 150,
              display: 'flex',
            }}
            bodyStyle={{ width: '100%' }}
          >
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <Text style={{ color: 'rgba(255,255,255,0.85)' }}>Среднее время анализа</Text>
              <Space align="center" size={8}>
                <Title level={2} style={{ color: 'white', margin: 0 }}>
                  {mockDashboardStats.avgProcessingTime}s
                </Title>
                <ThunderboltOutlined style={{ fontSize: 28, color: 'rgba(255,255,255,0.8)' }} />
              </Space>
              <Text style={{ color: 'rgba(255,255,255,0.85)' }}>Аптайм: {mockDashboardStats.uptime}%</Text>
            </Space>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} lg={14}>
          <Card className="medical-card" title="Нагрузка системы" bordered={false}>
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mockSystemLoad}>
                  <XAxis dataKey="time" />
                  <YAxis tickFormatter={(v) => `${Math.round(v * 100)}%`} />
                  <Tooltip formatter={(value: number) => `${(value * 100).toFixed(0)}%`} />
                  <Area type="monotone" dataKey="load" stroke="#1890ff" fill="#e6f7ff" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card className="medical-card" title="Отчеты по пациентам" bordered={false}>
            <List
              itemLayout="horizontal"
              dataSource={patientReports}
              renderItem={(report) => (
                <List.Item
                  className="medical-card-clickable"
                  style={{
                    padding: 8,
                    background: report.id === selectedPatientReportId ? '#f0f5ff' : 'transparent',
                    borderRadius: 8,
                  }}
                  onClick={() => setSelectedPatientReportId(report.id)}
                >
                  <List.Item.Meta
                    title={
                      <Space>
                        <Text strong>{report.patientName}</Text>
                        <Tag color={report.classification === 'normal' ? 'green' : 'red'}>
                          {report.classification === 'normal' ? 'Норма' : 'Патология'}
                        </Tag>
                      </Space>
                    }
                    description={
                      <Space direction="vertical" size={4}>
                        <Text type="secondary">{report.description}</Text>
                        <Text type="secondary">{formatDateTime(report.createdAt)}</Text>
                        <Text type="secondary">Уверенность: {formatConfidence(report.confidence)}</Text>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
            {selectedPatientReport && (
              <Card size="small" className="medical-card" style={{ marginTop: 12 }}>
                <Space direction="vertical" size={6}>
                  <Space>
                    <Text strong>{selectedPatientReport.patientName}</Text>
                    <Tag color={selectedPatientReport.classification === 'normal' ? 'green' : 'red'}>
                      {selectedPatientReport.classification === 'normal' ? 'Норма' : 'Патология'}
                    </Tag>
                    <Tag>Уверенность {formatConfidence(selectedPatientReport.confidence)}</Tag>
                  </Space>
                  <Text type="secondary">{selectedPatientReport.description}</Text>
                  <Text type="secondary">{formatDateTime(selectedPatientReport.createdAt)}</Text>
                </Space>
              </Card>
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card className="medical-card" title="Недавние исследования" bordered={false}>
            <List
              dataSource={recentStudies}
              renderItem={(study) => (
                <List.Item
                  actions={[
                    <Tag key="status" color="blue">
                      {STUDY_STATUS_LABELS[study.status]}
                    </Tag>,
                  ]}
                >
                  <List.Item.Meta
                    title={getPatientName(study.patientId)}
                    description={
                      <Space direction="vertical">
                        <Text type="secondary">{study.description}</Text>
                        <Text type="secondary">Дата: {formatDateTime(study.studyDate)}</Text>
                      </Space>
                    }
                  />
                  <Space direction="vertical" align="end">
                    <Text strong>Модальность: {study.modality}</Text>
                    <Text type="secondary">Зона: {study.bodyPart}</Text>
                  </Space>
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}

