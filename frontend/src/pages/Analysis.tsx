import { useEffect, useMemo, useState } from 'react'
import { Card, Space, Tag, Typography, Empty, Spin, Row, Col, Select, Modal, Descriptions, Button, Divider, Popconfirm, message, DatePicker, Input } from 'antd'
import { DeleteOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import { analysisApi } from '@/api/analysis.api'
import { uploadApi } from '@/api/upload.api'
import { AnalysisCard } from '@/components/analysis/AnalysisCard'
import { XRayViewer } from '@/components/analysis/XRayViewer'
import { ConfidenceChart } from '@/components/analysis/ConfidenceChart'
import type { AnalysisResult } from '@/types/analysis'
import { SEVERITY_COLORS } from '@/utils/constants'
import dayjs, { type Dayjs } from 'dayjs'
import isBetween from 'dayjs/plugin/isBetween'

dayjs.extend(isBetween)

const { Title, Text } = Typography
const { RangePicker } = DatePicker

type TypeFilter = 'all' | 'chest' | 'bone'
type ClassFilter = 'all' | 'normal' | 'pathology'

export const AnalysisPage = () => {
  const [loading, setLoading] = useState(true)
  const [analyses, setAnalyses] = useState<AnalysisResult[]>([])
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [classFilter, setClassFilter] = useState<ClassFilter>('all')
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>(null)
  const [searchName, setSearchName] = useState('')
  const [selectedAnalysis, setSelectedAnalysis] = useState<AnalysisResult | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await analysisApi.getAllAnalyses()
      setAnalyses(data || [])
    } catch (error) {
      console.error('Ошибка загрузки анализов:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteAnalysis = async (analysisId: string) => {
    try {
      await analysisApi.deleteAnalysis(analysisId)
      message.success('Анализ удалён')
      setSelectedAnalysis(null)
      loadData()
    } catch (error: any) {
      message.error(error?.response?.data?.error || 'Ошибка удаления анализа')
    }
  }

  const handleReAnalyze = async (imageId: string, patientId: string) => {
    setSelectedAnalysis(null)
    try {
      message.loading({ content: 'AI-анализ запущен...', key: 'reanalyze', duration: 0 })
      await analysisApi.analyzeImage(imageId, patientId)
      message.success({ content: 'Анализ завершён!', key: 'reanalyze' })
      loadData()
    } catch (error: any) {
      message.error({ content: error?.response?.data?.error || 'Ошибка при запуске анализа', key: 'reanalyze' })
    }
  }

  const hasActiveFilters = typeFilter !== 'all' || classFilter !== 'all' || dateRange !== null || searchName !== ''

  const handleResetFilters = () => {
    setTypeFilter('all')
    setClassFilter('all')
    setDateRange(null)
    setSearchName('')
  }

  const filtered = useMemo(() => {
    let result = analyses
    if (typeFilter !== 'all') result = result.filter((a) => a.imageType === typeFilter)
    if (classFilter !== 'all') result = result.filter((a) => a.overallClassification === classFilter)
    if (dateRange) {
      result = result.filter((a) => {
        const date = dayjs(a.createdAt)
        return date.isAfter(dateRange[0].startOf('day')) && date.isBefore(dateRange[1].endOf('day'))
      })
    }
    if (searchName) {
      result = result.filter((a) =>
        a.patientName?.toLowerCase().includes(searchName.toLowerCase())
      )
    }
    return result
  }, [analyses, typeFilter, classFilter, dateRange, searchName])

  const stats = {
    total: analyses.length,
    normal: analyses.filter((a) => a.overallClassification === 'normal').length,
    pathology: analyses.filter((a) => a.overallClassification === 'pathology').length,
  }

  const rangePresets: { label: string; value: [Dayjs, Dayjs] }[] = [
    { label: 'Сегодня', value: [dayjs().startOf('day'), dayjs().endOf('day')] },
    { label: 'Неделя', value: [dayjs().subtract(7, 'day').startOf('day'), dayjs().endOf('day')] },
    { label: 'Месяц', value: [dayjs().subtract(1, 'month').startOf('day'), dayjs().endOf('day')] },
  ]

  if (loading) {
    return (
      <div className="page-container">
        <Card>
          <div style={{ textAlign: 'center', padding: 40 }}>
            <Spin size="large" />
            <div style={{ marginTop: 16 }}>
              <Text>Загрузка анализов...</Text>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={3} className="page-title">
          Анализ снимков
        </Title>
        <Text className="page-subtitle">Результаты AI-анализа рентгеновских снимков</Text>
      </div>

      {/* Stats */}
      {analyses.length > 0 && (
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={8}>
            <Card size="small" style={{ background: '#f6ffed', border: '1px solid #b7eb8f' }}>
              <div style={{ textAlign: 'center' }}>
                <Text type="secondary" style={{ fontSize: 12 }}>Норма</Text>
                <div style={{ fontSize: 24, fontWeight: 'bold', color: '#52c41a' }}>{stats.normal}</div>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card size="small" style={{ background: '#fff1f0', border: '1px solid #ffccc7' }}>
              <div style={{ textAlign: 'center' }}>
                <Text type="secondary" style={{ fontSize: 12 }}>Патология</Text>
                <div style={{ fontSize: 24, fontWeight: 'bold', color: '#ff4d4f' }}>{stats.pathology}</div>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card size="small" style={{ background: '#f0f5ff', border: '1px solid #adc6ff' }}>
              <div style={{ textAlign: 'center' }}>
                <Text type="secondary" style={{ fontSize: 12 }}>Всего</Text>
                <div style={{ fontSize: 24, fontWeight: 'bold', color: '#1890ff' }}>{stats.total}</div>
              </div>
            </Card>
          </Col>
        </Row>
      )}

      {/* Filters */}
      <Card size="small" style={{ marginBottom: 16 }}>
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} sm={12} md={6}>
            <Select
              value={typeFilter}
              onChange={setTypeFilter}
              style={{ width: '100%' }}
              options={[
                { value: 'all', label: 'Все типы' },
                { value: 'chest', label: 'Грудная клетка' },
                { value: 'bone', label: 'Кости' },
              ]}
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Select
              value={classFilter}
              onChange={setClassFilter}
              style={{ width: '100%' }}
              options={[
                { value: 'all', label: 'Все результаты' },
                { value: 'normal', label: 'Норма' },
                { value: 'pathology', label: 'Патология' },
              ]}
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <RangePicker
              value={dateRange}
              onChange={(dates) => setDateRange(dates as [Dayjs, Dayjs] | null)}
              format="DD.MM.YYYY"
              placeholder={['Дата от', 'Дата до']}
              presets={rangePresets}
              style={{ width: '100%' }}
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Input
              placeholder="Поиск по ФИО"
              prefix={<SearchOutlined />}
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              allowClear
            />
          </Col>
        </Row>

        {/* Counter + reset */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
          <Text type="secondary">Найдено: {filtered.length} анализов</Text>
          {hasActiveFilters && (
            <Button type="link" onClick={handleResetFilters} style={{ padding: 0 }}>
              Сбросить фильтры
            </Button>
          )}
        </div>
      </Card>

      {/* Analysis list */}
      <Card className="medical-card" bordered={false} title="Результаты AI-анализа">
        {filtered.length > 0 ? (
          <Space direction="vertical" size={8} style={{ width: '100%' }}>
            {filtered.map((analysis) => (
              <AnalysisCard
                key={analysis.id}
                analysis={analysis}
                onClick={() => setSelectedAnalysis(analysis)}
                onDelete={handleDeleteAnalysis}
              />
            ))}
          </Space>
        ) : (
          <Empty
            description={analyses.length === 0 ? 'Нет анализов' : 'Нет анализов по выбранным фильтрам'}
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          >
            {analyses.length === 0 && (
              <Text type="secondary">
                Загрузите рентгеновские снимки и запустите AI-анализ на странице пациента
              </Text>
            )}
          </Empty>
        )}
      </Card>

      {/* Detail modal */}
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
            {/* XRay Viewer */}
            <XRayViewer
              imageUrl={uploadApi.getImageUrl(selectedAnalysis.imageId)}
              heatmapUrl={
                selectedAnalysis.heatmapPath
                  ? analysisApi.getHeatmapUrl(selectedAnalysis.id)
                  : undefined
              }
            />

            {/* Confidence chart for chest */}
            {selectedAnalysis.imageType === 'chest' && selectedAnalysis.classifications.length > 0 && (
              <Card size="small" title="Confidence по классам (14 патологий)">
                <ConfidenceChart classifications={selectedAnalysis.classifications} />
              </Card>
            )}

            {/* Bone result */}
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

            {/* Findings */}
            {selectedAnalysis.findings.length > 0 && (
              <Card size="small" title="Обнаруженные патологии">
                <Space direction="vertical" size={8} style={{ width: '100%' }}>
                  {selectedAnalysis.findings.map((finding) => (
                    <Card
                      key={finding.id}
                      size="small"
                      style={{
                        borderLeft: `3px solid ${SEVERITY_COLORS[finding.severity]}`,
                      }}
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
                          <Text type="secondary">
                            {(finding.confidence * 100).toFixed(1)}%
                          </Text>
                        </Space>
                        <Text type="secondary" style={{ fontSize: 13 }}>
                          {finding.description}
                        </Text>
                      </Space>
                    </Card>
                  ))}
                </Space>
              </Card>
            )}

            <Divider />
            <Space>
              <Button
                icon={<ReloadOutlined />}
                onClick={() => handleReAnalyze(selectedAnalysis.imageId, selectedAnalysis.patientId)}
              >
                Повторный анализ
              </Button>
              <Popconfirm
                title="Удалить анализ?"
                description="Результат анализа будет удалён без возможности восстановления"
                onConfirm={() => handleDeleteAnalysis(selectedAnalysis.id)}
                okText="Удалить"
                cancelText="Отмена"
                okButtonProps={{ danger: true }}
              >
                <Button danger icon={<DeleteOutlined />}>
                  Удалить анализ
                </Button>
              </Popconfirm>
            </Space>
          </Space>
        )}
      </Modal>
    </div>
  )
}
