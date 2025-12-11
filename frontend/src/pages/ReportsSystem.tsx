import { useMemo, useState } from 'react'
import { Card, Col, Descriptions, List, Row, Space, Tag, Timeline, Typography } from 'antd'
import { FileTextOutlined, CheckCircleOutlined, WarningOutlined, LineChartOutlined } from '@ant-design/icons'
import { mockReports } from '@/utils/mockData'
import { formatDateTime } from '@/utils/formatters'
import { SEVERITY_COLORS, SEVERITY_LABELS } from '@/utils/constants'

const { Title, Text, Paragraph } = Typography

export const ReportsSystemPage = () => {
  const [selectedReportId, setSelectedReportId] = useState(mockReports[0]?.id)
  const selectedReport = useMemo(
    () => mockReports.find((report) => report.id === selectedReportId) || mockReports[0],
    [selectedReportId]
  )

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={3} className="page-title">
          Отчеты о системе
        </Title>
        <Text className="page-subtitle">Метрики модели, стабильность и инциденты</Text>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card className="medical-card" title="Последние отчеты" bordered={false}>
            <List
              itemLayout="vertical"
              dataSource={mockReports}
              renderItem={(report) => (
                <List.Item
                  key={report.id}
                  className="medical-card-clickable"
                  onClick={() => setSelectedReportId(report.id)}
                  style={{
                    background: report.id === selectedReportId ? '#f0f5ff' : 'transparent',
                    borderRadius: 8,
                    padding: 12,
                  }}
                >
                  <List.Item.Meta
                    title={
                      <Space>
                        <FileTextOutlined />
                        <Text strong>{report.title}</Text>
                      </Space>
                    }
                    description={
                      <Space direction="vertical" size={4}>
                        <Text type="secondary">{formatDateTime(report.createdAt)}</Text>
                        <Text type="secondary">Автор: {report.author}</Text>
                        <Text>{report.summary}</Text>
                        <Space>
                          <Tag color="green">Accuracy {(report.metrics.accuracy * 100).toFixed(1)}%</Tag>
                          <Tag color="blue">F1 {(report.metrics.f1 * 100).toFixed(1)}%</Tag>
                        </Space>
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
            title={
              <Space>
                <FileTextOutlined />
                <span>{selectedReport.title}</span>
              </Space>
            }
            extra={<Text type="secondary">{formatDateTime(selectedReport.createdAt)}</Text>}
            bordered={false}
          >
            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
              <Text type="secondary">Автор: {selectedReport.author}</Text>
              <Paragraph>{selectedReport.summary}</Paragraph>

              <Descriptions column={2} size="small">
                <Descriptions.Item label="Accuracy">
                  {(selectedReport.metrics.accuracy * 100).toFixed(1)}%
                </Descriptions.Item>
                <Descriptions.Item label="Precision">
                  {(selectedReport.metrics.precision * 100).toFixed(1)}%
                </Descriptions.Item>
                <Descriptions.Item label="Recall">
                  {(selectedReport.metrics.recall * 100).toFixed(1)}%
                </Descriptions.Item>
                <Descriptions.Item label="F1">
                  {(selectedReport.metrics.f1 * 100).toFixed(1)}%
                </Descriptions.Item>
                <Descriptions.Item label="Исследований">
                  {selectedReport.metrics.processedStudies}
                </Descriptions.Item>
                <Descriptions.Item label="Среднее время">
                  {selectedReport.metrics.avgProcessingTime} c
                </Descriptions.Item>
                <Descriptions.Item label="Аномалий">
                  {selectedReport.metrics.anomalies}
                </Descriptions.Item>
                <Descriptions.Item label="Аптайм">
                  {selectedReport.metrics.uptime}%
                </Descriptions.Item>
              </Descriptions>

              <div>
                <Text strong>Находки</Text>
                <Timeline style={{ marginTop: 12 }}>
                  {selectedReport.findings.map((finding) => (
                    <Timeline.Item
                      key={finding.id}
                      dot={
                        finding.severity === 'high' ? (
                          <WarningOutlined style={{ color: SEVERITY_COLORS[finding.severity] }} />
                        ) : (
                          <CheckCircleOutlined style={{ color: SEVERITY_COLORS[finding.severity] }} />
                        )
                      }
                    >
                      <Space direction="vertical" size={4}>
                        <Space>
                          <Text strong>{finding.title}</Text>
                          <Tag color={SEVERITY_COLORS[finding.severity]}>
                            {SEVERITY_LABELS[finding.severity]}
                          </Tag>
                        </Space>
                        <Text type="secondary">{finding.description}</Text>
                      </Space>
                    </Timeline.Item>
                  ))}
                </Timeline>
              </div>

              <div>
                <Text strong>Рекомендации</Text>
                <Space direction="vertical" size={6} style={{ marginTop: 8 }}>
                  {selectedReport.recommendations.map((rec) => (
                    <Card size="small" key={rec} className="medical-card">
                      <Space>
                        <LineChartOutlined />
                        <Text>{rec}</Text>
                      </Space>
                    </Card>
                  ))}
                </Space>
              </div>
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  )
}

