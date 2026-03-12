import { useMemo, useState } from 'react'
import { Card, Col, Descriptions, List, Row, Space, Tag, Timeline, Typography } from 'antd'
import { FileTextOutlined, CheckCircleOutlined, WarningOutlined, LineChartOutlined } from '@ant-design/icons'
import type { Report } from '@/types/report'

const mockReports: Report[] = [
  {
    id: 'report-001',
    title: 'Еженедельный отчет по качеству модели',
    createdAt: '2024-01-15T18:00:00',
    author: 'Д-р Смирнова',
    summary: 'Модель демонстрирует стабильную точность. Внимание к случаям низкой контрастности, где падает recall.',
    metrics: { accuracy: 0.93, precision: 0.91, recall: 0.89, f1: 0.90, processedStudies: 142, avgProcessingTime: 1.8, anomalies: 3, uptime: 99.3 },
    findings: [
      { id: 'f1', title: 'Снижение recall на низкой контрастности', description: 'На снимках с низким SNR модель чаще пропускает мелкие инфильтрации.', severity: 'medium' },
      { id: 'f2', title: 'Повышенное время обработки в пиковые часы', description: 'Среднее время выросло до 2.4 c в окне 10:00-12:00.', severity: 'low' },
    ],
    recommendations: [
      'Добавить аугментации с шумом для повышения устойчивости к низкой контрастности.',
      'Включить авто-масштабирование под пиковой нагрузкой.',
      'Проверить очереди обработки для групповых загрузок.',
    ],
  },
  {
    id: 'report-002',
    title: 'Инцидент: ложноположительные патологии',
    createdAt: '2024-01-12T10:30:00',
    author: 'Д-р Иванов',
    summary: 'Обнаружены 2 ложноположительных случая на нормальных снимках из-за артефактов разметки.',
    metrics: { accuracy: 0.91, precision: 0.88, recall: 0.90, f1: 0.89, processedStudies: 95, avgProcessingTime: 1.7, anomalies: 2, uptime: 99.1 },
    findings: [
      { id: 'f3', title: 'Артефакт разметки', description: 'Маркер ECG на снимке попал в полигон сегментации, вызвав ложную патологию.', severity: 'medium' },
    ],
    recommendations: [
      'Фильтровать снимки с внешними артефактами перед анализом.',
      'Добавить правило пост-обработки: игнорирование мелких объектов вне анатомических зон.',
    ],
  },
]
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

