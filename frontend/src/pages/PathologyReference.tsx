import { useEffect, useState, useMemo } from 'react'
import { Typography, Tabs, Collapse, Tag, Spin, Card, Space, Statistic } from 'antd'
import {
  MedicineBoxOutlined,
  AlertOutlined,
  EyeOutlined,
  RobotOutlined,
  BarChartOutlined,
  LinkOutlined,
} from '@ant-design/icons'
import { analysisApi } from '@/api/analysis.api'
import {
  CHEST_PATHOLOGIES,
  BONE_PATHOLOGIES,
  type PathologyInfo,
} from '@/data/pathologyData'
import type { AnalysisResult } from '@/types/analysis'

const { Title, Text, Paragraph } = Typography

const SEVERITY_TAG: Record<string, { color: string; label: string }> = {
  high: { color: 'red', label: 'Высокая' },
  medium: { color: 'orange', label: 'Средняя' },
  low: { color: 'blue', label: 'Низкая' },
}

interface PathologyStats {
  count: number
  total: number
  percent: string
}

export const PathologyReferencePage = () => {
  const [analyses, setAnalyses] = useState<AnalysisResult[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    analysisApi
      .getAllAnalyses()
      .then((data) => setAnalyses(data || []))
      .catch(() => setAnalyses([]))
      .finally(() => setLoading(false))
  }, [])

  const stats = useMemo(() => {
    const map: Record<string, PathologyStats> = {}
    const chestTotal = analyses.filter((a) => a.imageType === 'chest').length
    const boneTotal = analyses.filter((a) => a.imageType === 'bone').length

    const countByType: Record<string, number> = {}
    for (const a of analyses) {
      for (const f of a.findings || []) {
        countByType[f.type] = (countByType[f.type] || 0) + 1
      }
    }

    for (const p of CHEST_PATHOLOGIES) {
      const count = countByType[p.id] || 0
      map[p.id] = {
        count,
        total: chestTotal,
        percent: chestTotal > 0 ? ((count / chestTotal) * 100).toFixed(1) : '0',
      }
    }

    for (const p of BONE_PATHOLOGIES) {
      const count = countByType[p.id] || 0
      map[p.id] = {
        count,
        total: boneTotal,
        percent: boneTotal > 0 ? ((count / boneTotal) * 100).toFixed(1) : '0',
      }
    }

    return map
  }, [analyses])

  const renderPathologyCard = (p: PathologyInfo) => {
    const sev = SEVERITY_TAG[p.severity]
    const s = stats[p.id]
    return (
      <Card
        key={p.id}
        size="small"
        style={{ marginBottom: 12 }}
        title={
          <Space>
            <Text strong>
              {p.nameRu} ({p.nameEn})
            </Text>
            <Tag color={sev.color}>{sev.label}</Tag>
          </Space>
        }
      >
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <div>
            <Space size={4} align="center" style={{ marginBottom: 4 }}>
              <MedicineBoxOutlined style={{ color: '#1890ff' }} />
              <Text strong>Описание</Text>
            </Space>
            <Paragraph style={{ margin: 0, paddingLeft: 20 }}>
              {p.description}
            </Paragraph>
          </div>

          <div>
            <Space size={4} align="center" style={{ marginBottom: 4 }}>
              <EyeOutlined style={{ color: '#52c41a' }} />
              <Text strong>Характерные признаки на снимке</Text>
            </Space>
            <ul style={{ margin: 0, paddingLeft: 36 }}>
              {p.signsOnXray.map((sign, i) => (
                <li key={i}>{sign}</li>
              ))}
            </ul>
          </div>

          <div>
            <Space size={4} align="center" style={{ marginBottom: 4 }}>
              <RobotOutlined style={{ color: '#722ed1' }} />
              <Text strong>Что определяет модель</Text>
            </Space>
            <Paragraph style={{ margin: 0, paddingLeft: 20 }}>
              {p.modelInfo}
            </Paragraph>
          </div>

          {p.threshold !== undefined && (
            <div>
              <Space size={4} align="center" style={{ marginBottom: 4 }}>
                <AlertOutlined style={{ color: '#faad14' }} />
                <Text strong>Порог уверенности модели</Text>
              </Space>
              <Paragraph style={{ margin: 0, paddingLeft: 20 }}>
                {p.threshold}
              </Paragraph>
            </div>
          )}

          {s && (
            <div>
              <Space size={4} align="center" style={{ marginBottom: 4 }}>
                <BarChartOutlined style={{ color: '#13c2c2' }} />
                <Text strong>Статистика в системе</Text>
              </Space>
              <Paragraph style={{ margin: 0, paddingLeft: 20 }}>
                Обнаружено: {s.count} раз из {s.total} анализов ({s.percent}%)
              </Paragraph>
            </div>
          )}

          {p.references && p.references.length > 0 && (
            <div>
              <Space size={4} align="center" style={{ marginBottom: 4 }}>
                <LinkOutlined style={{ color: '#eb2f96' }} />
                <Text strong>Источники и материалы</Text>
              </Space>
              <ul style={{ margin: 0, paddingLeft: 36 }}>
                {p.references.map((ref, i) => (
                  <li key={i}>
                    <a href={ref.url} target="_blank" rel="noopener noreferrer">
                      {ref.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Space>
      </Card>
    )
  }

  const chestItems = CHEST_PATHOLOGIES.map((p) => ({
    key: p.id,
    label: (
      <Space>
        <Text strong>
          {p.nameRu} ({p.nameEn})
        </Text>
        <Tag color={SEVERITY_TAG[p.severity].color}>
          {SEVERITY_TAG[p.severity].label}
        </Tag>
      </Space>
    ),
    children: renderPathologyCard(p),
  }))

  const boneItems = BONE_PATHOLOGIES.map((p) => ({
    key: p.id,
    label: (
      <Space>
        <Text strong>
          {p.nameRu} ({p.nameEn})
        </Text>
        <Tag color={SEVERITY_TAG[p.severity].color}>
          {SEVERITY_TAG[p.severity].label}
        </Tag>
      </Space>
    ),
    children: renderPathologyCard(p),
  }))

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={3} className="page-title">
          Справочник патологий
        </Title>
        <Text className="page-subtitle">
          Информация о патологиях, которые определяет система
        </Text>
      </div>

      {loading ? (
        <Card>
          <div style={{ textAlign: 'center', padding: 40 }}>
            <Spin size="large" />
            <div style={{ marginTop: 16 }}>
              <Text>Загрузка статистики...</Text>
            </div>
          </div>
        </Card>
      ) : (
        <>
          <Card style={{ marginBottom: 16 }}>
            <Space size={32} wrap>
              <Statistic
                title="Всего анализов"
                value={analyses.length}
              />
              <Statistic
                title="Грудная клетка"
                value={analyses.filter((a) => a.imageType === 'chest').length}
              />
              <Statistic
                title="Кости"
                value={analyses.filter((a) => a.imageType === 'bone').length}
              />
            </Space>
          </Card>

          <Card>
            <Tabs
              defaultActiveKey="chest"
              items={[
                {
                  key: 'chest',
                  label: `Грудная клетка (${CHEST_PATHOLOGIES.length})`,
                  children: (
                    <Collapse
                      accordion
                      items={chestItems}
                    />
                  ),
                },
                {
                  key: 'bone',
                  label: `Кости (${BONE_PATHOLOGIES.length})`,
                  children: (
                    <Collapse
                      accordion
                      items={boneItems}
                    />
                  ),
                },
              ]}
            />
          </Card>
        </>
      )}
    </div>
  )
}
