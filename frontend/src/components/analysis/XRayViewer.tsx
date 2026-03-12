import { useState } from 'react'
import { Slider, Space, Typography, Switch } from 'antd'
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch'
import { ZoomInOutlined, ZoomOutOutlined, UndoOutlined } from '@ant-design/icons'

const { Text } = Typography

interface XRayViewerProps {
  imageUrl: string
  heatmapUrl?: string
}

export const XRayViewer = ({ imageUrl, heatmapUrl }: XRayViewerProps) => {
  const [heatmapOpacity, setHeatmapOpacity] = useState(50)
  const [showHeatmap, setShowHeatmap] = useState(true)

  return (
    <div>
      <TransformWrapper
        initialScale={1}
        minScale={0.5}
        maxScale={4}
        centerOnInit
      >
        {({ zoomIn, zoomOut, resetTransform }) => (
          <>
            <div style={{ marginBottom: 8, display: 'flex', gap: 8 }}>
              <button
                onClick={() => zoomIn()}
                style={{ cursor: 'pointer', padding: '4px 8px', border: '1px solid #d9d9d9', borderRadius: 4, background: '#fff' }}
              >
                <ZoomInOutlined /> Увеличить
              </button>
              <button
                onClick={() => zoomOut()}
                style={{ cursor: 'pointer', padding: '4px 8px', border: '1px solid #d9d9d9', borderRadius: 4, background: '#fff' }}
              >
                <ZoomOutOutlined /> Уменьшить
              </button>
              <button
                onClick={() => resetTransform()}
                style={{ cursor: 'pointer', padding: '4px 8px', border: '1px solid #d9d9d9', borderRadius: 4, background: '#fff' }}
              >
                <UndoOutlined /> Сбросить
              </button>
            </div>

            <TransformComponent
              wrapperStyle={{
                width: '100%',
                height: 500,
                border: '1px solid #d9d9d9',
                borderRadius: 8,
                overflow: 'hidden',
                background: '#000',
              }}
            >
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <img
                  src={imageUrl}
                  alt="Рентгеновский снимок"
                  style={{ maxHeight: 500, display: 'block' }}
                />
                {heatmapUrl && showHeatmap && (
                  <img
                    src={heatmapUrl}
                    alt="Grad-CAM хитмап"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      opacity: heatmapOpacity / 100,
                      pointerEvents: 'none',
                    }}
                  />
                )}
              </div>
            </TransformComponent>
          </>
        )}
      </TransformWrapper>

      {heatmapUrl && (
        <Space direction="vertical" style={{ width: '100%', marginTop: 12 }}>
          <Space>
            <Switch
              checked={showHeatmap}
              onChange={setShowHeatmap}
              size="small"
            />
            <Text>Grad-CAM хитмап</Text>
          </Space>
          {showHeatmap && (
            <Space style={{ width: '100%' }}>
              <Text type="secondary" style={{ whiteSpace: 'nowrap' }}>Прозрачность:</Text>
              <Slider
                min={0}
                max={100}
                value={heatmapOpacity}
                onChange={setHeatmapOpacity}
                style={{ flex: 1, minWidth: 200 }}
                tooltip={{ formatter: (v) => `${v}%` }}
              />
            </Space>
          )}
        </Space>
      )}
    </div>
  )
}
