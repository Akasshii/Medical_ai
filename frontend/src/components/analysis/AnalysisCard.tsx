import { Card, Tag, Typography, Popconfirm } from 'antd'
import {
  ClockCircleOutlined,
  DeleteOutlined,
  ExperimentOutlined,
} from '@ant-design/icons'
import type { AnalysisResult } from '@/types/analysis'
import { uploadApi } from '@/api/upload.api'
import { formatDate } from '@/utils/formatters'

const { Text } = Typography

interface AnalysisCardProps {
  analysis: AnalysisResult
  onClick?: () => void
  onDelete?: (id: string) => void
}

const IMAGE_TYPE_LABELS: Record<string, string> = {
  chest: 'Грудная клетка',
  bone: 'Кости',
}

export const AnalysisCard = ({ analysis, onClick, onDelete }: AnalysisCardProps) => {
  const isNormal = analysis.overallClassification === 'normal'
  const processingTimeSec = (analysis.processingTimeMs / 1000).toFixed(1)
  const imageUrl = uploadApi.getImageUrl(analysis.imageId)

  return (
    <Card
      hoverable={!!onClick}
      size="small"
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
      bodyStyle={{ padding: 0 }}
    >
      <div style={{ display: 'flex', alignItems: 'stretch' }}>
        {/* Preview image */}
        <div
          style={{
            width: 100,
            minHeight: 80,
            flexShrink: 0,
            background: '#f5f5f5',
            overflow: 'hidden',
          }}
        >
          <img
            src={imageUrl}
            alt="Снимок"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        </div>

        {/* Info */}
        <div style={{ flex: 1, padding: '10px 16px', minWidth: 0 }}>
          <Text strong style={{ fontSize: 15 }}>
            {analysis.patientName || 'Пациент'}
          </Text>

          <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {formatDate(analysis.createdAt)}
            </Text>
            <Tag color="blue" style={{ margin: 0 }}>
              {IMAGE_TYPE_LABELS[analysis.imageType] || analysis.imageType}
            </Tag>
            <Tag color={isNormal ? 'green' : 'red'} style={{ margin: 0 }}>
              {isNormal ? 'Норма' : 'Патология'}
            </Tag>
            {analysis.status === 'processing' && <Tag color="orange" style={{ margin: 0 }}>Обработка...</Tag>}
            {analysis.status === 'failed' && <Tag color="red" style={{ margin: 0 }}>Ошибка</Tag>}
            <Text type="secondary" style={{ fontSize: 12 }}>
              <ClockCircleOutlined /> {processingTimeSec}с
            </Text>
          </div>

          {analysis.findings?.length > 0 && (
            <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                <ExperimentOutlined /> Находки:
              </Text>
              {analysis.findings.filter(f => f.confidence > 0.5).slice(0, 4).map((f) => (
                <Tag
                  key={f.id}
                  color={f.severity === 'high' ? 'red' : f.severity === 'medium' ? 'orange' : 'blue'}
                  style={{ margin: 0, fontSize: 11 }}
                >
                  {f.typeRu}
                </Tag>
              ))}
              {analysis.findings.filter(f => f.confidence > 0.5).length > 4 && (
                <Text type="secondary" style={{ fontSize: 11 }}>
                  +{analysis.findings.filter(f => f.confidence > 0.5).length - 4}
                </Text>
              )}
            </div>
          )}
        </div>

        {/* Delete button */}
        {onDelete && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              paddingRight: 12,
              flexShrink: 0,
            }}
          >
            <Popconfirm
              title="Удалить анализ?"
              description="Результат будет удалён без возможности восстановления"
              onConfirm={(e) => {
                e?.stopPropagation()
                onDelete(analysis.id)
              }}
              onCancel={(e) => e?.stopPropagation()}
              okText="Удалить"
              cancelText="Отмена"
              okButtonProps={{ danger: true }}
            >
              <DeleteOutlined
                onClick={(e) => e.stopPropagation()}
                style={{ fontSize: 16, color: '#ff4d4f', padding: 8 }}
              />
            </Popconfirm>
          </div>
        )}
      </div>
    </Card>
  )
}
