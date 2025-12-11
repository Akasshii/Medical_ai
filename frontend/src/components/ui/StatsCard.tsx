import type { FC, ReactNode } from 'react'
import { Card, Typography } from 'antd'
import { ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons'

const { Title, Text } = Typography

interface StatsCardProps {
    title: string
    value: string | number
    icon?: ReactNode
    color?: 'primary' | 'success' | 'warning' | 'error'
    trend?: {
        value: number
        isPositive: boolean
    }
}

export const StatsCard: FC<StatsCardProps> = ({
    title,
    value,
    icon,
    color = 'primary',
    trend,
}) => {
    const colorClass = `stats-card${color !== 'primary' ? `-${color}` : ''}`

    return (
        <Card className={`medical-card ${colorClass}`} bordered={false}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                    <Text style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: 14 }}>
                        {title}
                    </Text>
                    <Title level={2} style={{ color: 'white', margin: '8px 0' }}>
                        {value}
                    </Title>
                    {trend && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            {trend.isPositive ? (
                                <ArrowUpOutlined style={{ color: 'white' }} />
                            ) : (
                                <ArrowDownOutlined style={{ color: 'white' }} />
                            )}
                            <Text style={{ color: 'white', fontSize: 12 }}>
                                {Math.abs(trend.value)}% за неделю
                            </Text>
                        </div>
                    )}
                </div>
                {icon && (
                    <div style={{
                        fontSize: 40,
                        color: 'rgba(255, 255, 255, 0.3)',
                        lineHeight: 1,
                    }}>
                        {icon}
                    </div>
                )}
            </div>
        </Card>
    )
}