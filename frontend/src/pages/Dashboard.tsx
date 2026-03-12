import { useEffect, useState } from 'react'
import { Card, Col, List, Row, Space, Typography, Spin, Empty } from 'antd'
import {
  ExperimentOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  ThunderboltOutlined,
  CalendarOutlined,
  TeamOutlined,
} from '@ant-design/icons'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { analysisApi } from '@/api/analysis.api'
import { AnalysisCard } from '@/components/analysis/AnalysisCard'
import type { DashboardStats, AnalysisResult } from '@/types/analysis'

const { Title, Text } = Typography

export const DashboardPage = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentAnalyses, setRecentAnalyses] = useState<AnalysisResult[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [statsData, allAnalyses] = await Promise.all([
        analysisApi.getStats().catch(() => null),
        analysisApi.getAllAnalyses().catch(() => []),
      ])
      setStats(statsData)
      setRecentAnalyses((allAnalyses || []).slice(0, 5))
    } catch (error) {
      console.error('Ошибка загрузки данных Dashboard:', error)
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
              <Text>Загрузка данных...</Text>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  const pieData = stats
    ? [
        { name: 'Норма', value: stats.normalCount, color: '#52c41a' },
        { name: 'Патология', value: stats.pathologyCount, color: '#ff4d4f' },
      ]
    : []

  const avgTimeSec = stats ? (stats.avgProcessingMs / 1000).toFixed(1) : '—'

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={3} className="page-title">
          Главная
        </Title>
        <Text className="page-subtitle">Статистика системы и последние анализы</Text>
      </div>

      {/* Stat cards */}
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
                <Title level={2} style={{ color: 'white', margin: 0 }}>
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
                <Title level={2} style={{ color: 'white', margin: 0 }}>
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
                <ThunderboltOutlined style={{ fontSize: 24, color: 'rgba(255,255,255,0.8)' }} />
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

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {/* Pie chart */}
        <Col xs={24} lg={10}>
          <Card className="medical-card" title="Соотношение норма / патология" bordered={false}>
            {stats && (stats.normalCount > 0 || stats.pathologyCount > 0) ? (
              <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {pieData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <Empty description="Нет данных для графика" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </Card>
        </Col>

        {/* Recent analyses */}
        <Col xs={24} lg={14}>
          <Card className="medical-card" title="Последние анализы" bordered={false}>
            {recentAnalyses.length > 0 ? (
              <List
                dataSource={recentAnalyses}
                renderItem={(analysis) => (
                  <List.Item style={{ padding: '8px 0' }}>
                    <div style={{ width: '100%' }}>
                      <AnalysisCard analysis={analysis} />
                    </div>
                  </List.Item>
                )}
              />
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
      </Row>
    </div>
  )
}
