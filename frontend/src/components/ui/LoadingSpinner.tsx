import type { FC } from 'react'
import { Spin } from 'antd'
import { LoadingOutlined } from '@ant-design/icons'

interface LoadingSpinnerProps {
    size?: 'small' | 'default' | 'large'
    tip?: string
}

export const LoadingSpinner: FC<LoadingSpinnerProps> = ({
    size = 'large',
    tip = 'Загрузка...'
}) => {
    return (
        <div className="loading-container">
            <Spin
                indicator={<LoadingOutlined style={{ fontSize: 48 }} spin />}
                size={size}
                tip={tip}
            />
        </div>
    )
}
