import { Card, Tag, Space, Typography } from 'antd'
import {
  ClockCircleOutlined,
  ExperimentOutlined,
} from '@ant-design/icons'
import type { AnalysisResult } from '@/types/analysis'
import { formatDateTime } from '@/utils/formatters'

const { Text } = Typography

interface AnalysisCardProps {
  analysis: AnalysisResult
  onClick?: () => void
}

const IMAGE_TYPE_LABELS: Record<string, string> = {
  chest: 'Грудная клетка',
  bone: 'Кости',
}

export const AnalysisCard = ({ analysis, onClick }: AnalysisCardProps) => {
  const isNormal = analysis.overallClassification === 'normal'
  const processingTimeSec = (analysis.processingTimeMs / 1000).toFixed(1)

  return (
    <Card
      hoverable
      size="small"
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      <Space direction="vertical" size={4} style={{ width: '100%' }}>
        <Space wrap>
          <Tag color="blue">{IMAGE_TYPE_LABELS[analysis.imageType] || analysis.imageType}</Tag>
          <Tag color={isNormal ? 'green' : 'red'}>
            {isNormal ? 'Норма' : 'Патология'}
          </Tag>
          {analysis.status === 'processing' && <Tag color="orange">Обработка...</Tag>}
          {analysis.status === 'failed' && <Tag color="red">Ошибка</Tag>}
        </Space>

        <Space size="middle">
          <Text type="secondary" style={{ fontSize: 12 }}>
            <ClockCircleOutlined /> {processingTimeSec}с
          </Text>
          {analysis.findings?.length > 0 && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              <ExperimentOutlined /> Находки: {analysis.findings.length}
            </Text>
          )}
          <Text type="secondary" style={{ fontSize: 12 }}>
            {formatDateTime(analysis.createdAt)}
          </Text>
        </Space>
      </Space>
    </Card>
  )
}
