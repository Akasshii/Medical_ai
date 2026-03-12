import { Typography } from 'antd'
import type { AnalysisClassification } from '@/types/analysis'

const { Text } = Typography

interface ConfidenceChartProps {
  classifications: AnalysisClassification[]
}

export const ConfidenceChart = ({ classifications }: ConfidenceChartProps) => {
  const sorted = [...classifications].sort((a, b) => b.confidence - a.confidence)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {sorted.map((cls) => {
        const pct = (cls.confidence * 100).toFixed(1)
        const thresholdPct = cls.threshold * 100
        const isAbove = cls.isPositive
        const barColor = isAbove ? (cls.confidence > 0.7 ? '#ff4d4f' : '#fa8c16') : '#52c41a'

        return (
          <div key={cls.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Text
              style={{
                width: 180,
                flexShrink: 0,
                fontSize: 13,
                fontWeight: isAbove ? 600 : 400,
                color: isAbove ? '#262626' : '#8c8c8c',
              }}
            >
              {cls.classNameRu}
            </Text>

            <div
              style={{
                flex: 1,
                height: 20,
                background: '#f0f0f0',
                borderRadius: 4,
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* Confidence bar */}
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  background: barColor,
                  borderRadius: 4,
                  transition: 'width 0.3s ease',
                }}
              />

              {/* Threshold line */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: `${thresholdPct}%`,
                  width: 2,
                  height: '100%',
                  background: '#262626',
                  opacity: 0.6,
                }}
                title={`Порог: ${thresholdPct.toFixed(1)}%`}
              />
            </div>

            <Text
              style={{
                width: 50,
                textAlign: 'right',
                fontSize: 12,
                fontWeight: isAbove ? 600 : 400,
                color: isAbove ? barColor : '#8c8c8c',
              }}
            >
              {pct}%
            </Text>
          </div>
        )
      })}
    </div>
  )
}
