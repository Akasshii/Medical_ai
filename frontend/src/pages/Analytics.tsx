import { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Typography,
  Card,
  Row,
  Col,
  Segmented,
  Spin,
  Empty,
  Table,
  Tag,
  Space,
} from 'antd'
import {
  ExperimentOutlined,
  WarningOutlined,
  ClockCircleOutlined,
  TeamOutlined,
} from '@ant-design/icons'
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import { analysisApi } from '@/api/analysis.api'
import { PATHOLOGY_NAMES, PATHOLOGY_SEVERITY } from '@/utils/pathologyNames'
import type { AnalysisResult } from '@/types/analysis'
import type { ColumnsType } from 'antd/es/table'

const { Title, Text } = Typography

type Period = '7 дней' | '30 дней' | 'Всё время'

const periodDays: Record<Period, number | null> = {
  '7 дней': 7,
  '30 дней': 30,
  'Всё время': null,
}

const SEVERITY_BAR_COLORS: Record<string, string> = {
  high: '#f5222d',
  medium: '#faad14',
  low: '#1890ff',
}

const formatDate = (dateStr: string) => {
  const d = new Date(dateStr)
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`
}

const formatDateTime = (dateStr: string) => {
  const d = new Date(dateStr)
  const date = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`
  const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  return `${date} ${time}`
}

export const AnalyticsPage = () => {
  const [allAnalyses, setAllAnalyses] = useState<AnalysisResult[]>([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<Period>('Всё время')

  useEffect(() => {
    analysisApi
      .getAllAnalyses()
      .then((data) => setAllAnalyses(data || []))
      .catch(() => setAllAnalyses([]))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    const days = periodDays[period]
    if (!days) return allAnalyses
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - days)
    return allAnalyses.filter((a) => new Date(a.createdAt) >= cutoff)
  }, [allAnalyses, period])

  // Stat cards
  const totalCount = filtered.length
  const pathologyCount = filtered.filter(
    (a) => a.overallClassification !== 'normal',
  ).length
  const avgTimeMs =
    totalCount > 0
      ? filtered.reduce((s, a) => s + a.processingTimeMs, 0) / totalCount
      : 0
  const avgTimeSec = (avgTimeMs / 1000).toFixed(1)
  const uniquePatients = new Set(filtered.map((a) => a.patientId)).size

  // Chart 1: analyses by day
  const analysesByDay = useMemo(() => {
    const map: Record<string, { total: number; pathology: number }> = {}
    for (const a of filtered) {
      const key = formatDate(a.createdAt)
      if (!map[key]) map[key] = { total: 0, pathology: 0 }
      map[key].total++
      if (a.overallClassification !== 'normal') map[key].pathology++
    }
    // Sort by actual date
    const sorted = filtered
      .map((a) => a.createdAt)
      .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
    const seen = new Set<string>()
    const result: { date: string; total: number; pathology: number }[] = []
    for (const d of sorted) {
      const key = formatDate(d)
      if (!seen.has(key)) {
        seen.add(key)
        result.push({ date: key, ...map[key] })
      }
    }
    return result
  }, [filtered])

  // Chart 2: image types pie
  const imageTypePie = useMemo(() => {
    const chest = filtered.filter((a) => a.imageType === 'chest').length
    const bone = filtered.filter((a) => a.imageType === 'bone').length
    return [
      { name: 'Грудная клетка', value: chest },
      { name: 'Кости', value: bone },
    ]
  }, [filtered])
  const PIE_COLORS = ['#1890ff', '#52c41a']

  // Chart 3: top pathologies
  const topPathologies = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const a of filtered) {
      for (const f of a.findings || []) {
        counts[f.type] = (counts[f.type] || 0) + 1
      }
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, count]) => ({
        name: PATHOLOGY_NAMES[name] || name,
        nameEn: name,
        count,
        fill: SEVERITY_BAR_COLORS[PATHOLOGY_SEVERITY[name] || 'low'],
      }))
  }, [filtered])

  // Chart 4: processing time per analysis (scatter)
  const timeScatterData = useMemo(() => {
    return filtered
      .slice()
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .map((a, idx) => ({
        index: idx + 1,
        time: +(a.processingTimeMs / 1000).toFixed(2),
        type: a.imageType,
        patient: a.patientName,
        date: formatDateTime(a.createdAt),
      }))
  }, [filtered])

  const overallAvgTime =
    totalCount > 0 ? +(avgTimeMs / 1000).toFixed(1) : 0

  // Table columns
  const columns: ColumnsType<AnalysisResult> = [
    {
      title: 'Дата',
      dataIndex: 'createdAt',
      key: 'date',
      sorter: (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      render: (val: string) => formatDateTime(val),
      defaultSortOrder: 'descend',
    },
    {
      title: 'Пациент',
      dataIndex: 'patientName',
      key: 'patient',
      sorter: (a, b) => a.patientName.localeCompare(b.patientName),
      render: (name: string, record) => (
        <Link to={`/patients/${record.patientId}`}>{name}</Link>
      ),
    },
    {
      title: 'Тип снимка',
      dataIndex: 'imageType',
      key: 'imageType',
      sorter: (a, b) => a.imageType.localeCompare(b.imageType),
      render: (val: string) =>
        val === 'chest' ? (
          <Tag color="blue">Грудная клетка</Tag>
        ) : (
          <Tag color="green">Кости</Tag>
        ),
    },
    {
      title: 'Результат',
      dataIndex: 'overallClassification',
      key: 'result',
      sorter: (a, b) =>
        a.overallClassification.localeCompare(b.overallClassification),
      render: (val: string) =>
        val === 'normal' ? (
          <Tag color="green">Норма</Tag>
        ) : (
          <Tag color="red">Патология</Tag>
        ),
    },
    {
      title: 'Патологии',
      key: 'findings',
      render: (_: unknown, record) =>
        (record.findings?.length ?? 0) > 0
          ? (record.findings || [])
              .map((f) => PATHOLOGY_NAMES[f.type] || f.typeRu || f.type)
              .join(', ')
          : '—',
    },
    {
      title: 'Время (с)',
      dataIndex: 'processingTimeMs',
      key: 'time',
      sorter: (a, b) => a.processingTimeMs - b.processingTimeMs,
      render: (val: number) => (val / 1000).toFixed(1),
    },
  ]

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

  if (allAnalyses.length === 0) {
    return (
      <div className="page-container">
        <div className="page-header">
          <Title level={3} className="page-title">
            Аналитика
          </Title>
        </div>
        <Card>
          <Empty description="Нет данных для отображения. Загрузите снимки для анализа." />
        </Card>
      </div>
    )
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={3} className="page-title">
          Аналитика
        </Title>
        <Text className="page-subtitle">
          Статистика и визуализация результатов анализов
        </Text>
      </div>

      {/* Period filter */}
      <div style={{ marginBottom: 16 }}>
        <Segmented
          options={['7 дней', '30 дней', 'Всё время']}
          value={period}
          onChange={(val) => setPeriod(val as Period)}
        />
      </div>

      {/* Stat cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card
            style={{
              background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
              color: 'white',
              minHeight: 120,
            }}
          >
            <Space direction="vertical" size={4}>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>
                Всего анализов
              </Text>
              <Space align="center" size={8}>
                <Title level={2} style={{ color: 'white', margin: 0 }}>
                  {totalCount}
                </Title>
                <ExperimentOutlined
                  style={{ fontSize: 24, color: 'rgba(255,255,255,0.8)' }}
                />
              </Space>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card
            style={{
              background: 'linear-gradient(135deg, #ff4d4f 0%, #cf1322 100%)',
              color: 'white',
              minHeight: 120,
            }}
          >
            <Space direction="vertical" size={4}>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>
                Патологий обнаружено
              </Text>
              <Space align="center" size={8}>
                <Title level={2} style={{ color: 'white', margin: 0 }}>
                  {pathologyCount}
                </Title>
                <WarningOutlined
                  style={{ fontSize: 24, color: 'rgba(255,255,255,0.8)' }}
                />
              </Space>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card
            style={{
              background: 'linear-gradient(135deg, #faad14 0%, #d48806 100%)',
              color: 'white',
              minHeight: 120,
            }}
          >
            <Space direction="vertical" size={4}>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>
                Среднее время анализа
              </Text>
              <Space align="center" size={8}>
                <Title level={2} style={{ color: 'white', margin: 0 }}>
                  {avgTimeSec}с
                </Title>
                <ClockCircleOutlined
                  style={{ fontSize: 24, color: 'rgba(255,255,255,0.8)' }}
                />
              </Space>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card
            style={{
              background: 'linear-gradient(135deg, #13c2c2 0%, #006d75 100%)',
              color: 'white',
              minHeight: 120,
            }}
          >
            <Space direction="vertical" size={4}>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>
                Уникальных пациентов
              </Text>
              <Space align="center" size={8}>
                <Title level={2} style={{ color: 'white', margin: 0 }}>
                  {uniquePatients}
                </Title>
                <TeamOutlined
                  style={{ fontSize: 24, color: 'rgba(255,255,255,0.8)' }}
                />
              </Space>
            </Space>
          </Card>
        </Col>
      </Row>

      {/* Charts 2x2 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {/* Chart 1: Analyses by day */}
        <Col xs={24} lg={12}>
          <Card title="Анализы по дням" bordered={false}>
            {analysesByDay.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={analysesByDay}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="total"
                    name="Всего"
                    stroke="#1890ff"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="pathology"
                    name="С патологией"
                    stroke="#f5222d"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="Нет данных за выбранный период" />
            )}
          </Card>
        </Col>

        {/* Chart 2: Image types pie */}
        <Col xs={24} lg={12}>
          <Card title="Типы снимков" bordered={false}>
            {filtered.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={imageTypePie}
                    isAnimationActive={false}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    dataKey="value"
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {imageTypePie.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="Нет данных за выбранный период" />
            )}
          </Card>
        </Col>

        {/* Chart 3: Top pathologies */}
        <Col xs={24} lg={12}>
          <Card title="Топ патологий" bordered={false}>
            {topPathologies.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={topPathologies}
                  layout="vertical"
                  margin={{ left: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={130}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip />
                  <Bar dataKey="count" name="Количество" isAnimationActive={false}>
                    {topPathologies.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="Патологии не обнаружены" />
            )}
          </Card>
        </Col>

        {/* Chart 4: Processing time */}
        <Col xs={24} lg={12}>
          <Card title="Время анализа" bordered={false}>
            {timeScatterData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="index"
                    name="Анализ"
                    label={{ value: 'Номер анализа', position: 'insideBottom', offset: -5, fontSize: 12 }}
                    allowDecimals={false}
                  />
                  <YAxis
                    type="number"
                    dataKey="time"
                    name="Время"
                    unit="с"
                  />
                  <ZAxis range={[50, 50]} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null
                      const d = payload[0].payload
                      return (
                        <div style={{ background: '#fff', border: '1px solid #e8e8e8', borderRadius: 6, padding: '8px 12px', fontSize: 13 }}>
                          <div><strong>{d.patient}</strong></div>
                          <div>{d.date}</div>
                          <div>Время: <strong>{d.time}с</strong></div>
                          <div>Тип: {d.type === 'chest' ? 'Грудная клетка' : 'Кости'}</div>
                        </div>
                      )
                    }}
                  />
                  <Legend />
                  <ReferenceLine
                    y={overallAvgTime}
                    stroke="#ff4d4f"
                    strokeDasharray="5 5"
                    label={{
                      value: `Среднее: ${overallAvgTime}с`,
                      position: 'right',
                      fill: '#ff4d4f',
                      fontSize: 12,
                    }}
                  />
                  <Scatter
                    name="Грудная клетка"
                    data={timeScatterData.filter((d) => d.type === 'chest')}
                    fill="#1890ff"
                    isAnimationActive={false}
                  />
                  <Scatter
                    name="Кости"
                    data={timeScatterData.filter((d) => d.type === 'bone')}
                    fill="#52c41a"
                    isAnimationActive={false}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="Нет данных за выбранный период" />
            )}
          </Card>
        </Col>
      </Row>

      {/* Summary table */}
      <Card title="Сводная таблица анализов" bordered={false}>
        <Table<AnalysisResult>
          dataSource={filtered}
          columns={columns}
          rowKey="id"
          pagination={{ pageSize: 10, showSizeChanger: false }}
          scroll={{ x: 800 }}
        />
      </Card>
    </div>
  )
}
