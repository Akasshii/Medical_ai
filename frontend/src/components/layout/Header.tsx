import type { FC } from 'react'
import { useNavigate } from 'react-router-dom'
import { Layout, Button, Avatar, Dropdown, Space, Typography } from 'antd'
import {
    UserOutlined,
    LogoutOutlined,
    SettingOutlined,
    BellOutlined,
} from '@ant-design/icons'
import { useAuthStore } from '@/store/authStore'
import { ROUTES } from '@/utils/constants'
import type { MenuProps } from 'antd'

const { Header: AntHeader } = Layout
const { Text } = Typography

export const Header: FC = () => {
    const navigate = useNavigate()
    const { user, logout } = useAuthStore()

    const handleLogout = () => {
        logout()
        navigate('/login')
    }

    const userMenuItems: MenuProps['items'] = [
        {
            key: 'profile',
            icon: <UserOutlined />,
            label: 'Профиль',
            onClick: () => {
                navigate(ROUTES.PROFILE)
            },
        },
        {
            key: 'settings',
            icon: <SettingOutlined />,
            label: 'Настройки',
            onClick: () => {
                navigate(ROUTES.SETTINGS)
            },
        },
        {
            type: 'divider',
        },
        {
            key: 'logout',
            icon: <LogoutOutlined />,
            label: 'Выйти',
            danger: true,
            onClick: handleLogout,
        },
    ]

    return (
        <AntHeader
            style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: '#fff',
                borderBottom: '1px solid #f0f0f0',
            }}
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>

            </div>

            <Space size="large">
                {/* Уведомления */}
                <Button
                    type="text"
                    icon={<BellOutlined style={{ fontSize: 18 }} />}
                    style={{ display: 'flex', alignItems: 'center' }}
                />

                {/* Пользователь */}
                <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                    <Space style={{ cursor: 'pointer' }}>
                        <Avatar
                            style={{ backgroundColor: '#1890ff' }}
                            icon={<UserOutlined />}
                        />
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                            <Text strong>{user?.name || 'Пользователь'}</Text>
                            <Text type="secondary" style={{ fontSize: 12 }}>
                                {user?.role === 'radiologist' ? 'Рентгенолог' : 'Врач'}
                            </Text>
                        </div>
                    </Space>
                </Dropdown>
            </Space>
        </AntHeader>
    )
}