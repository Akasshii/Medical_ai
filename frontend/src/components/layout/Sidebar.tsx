import type { FC } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Typography } from 'antd'
import {
    DashboardOutlined,
    TeamOutlined,
    ExperimentOutlined,
    FileTextOutlined,
    SettingOutlined,
} from '@ant-design/icons'
import { ROUTES } from '@/utils/constants'
import type { MenuProps } from 'antd'

const { Sider } = Layout

type MenuItem = Required<MenuProps>['items'][number]

export const Sidebar: FC = () => {
    const navigate = useNavigate()
    const location = useLocation()

    const menuItems: MenuItem[] = [
        {
            key: ROUTES.DASHBOARD,
            icon: <DashboardOutlined />,
            label: 'Главная',
            onClick: () => navigate(ROUTES.DASHBOARD),
        },
        {
            key: ROUTES.PATIENTS,
            icon: <TeamOutlined />,
            label: 'Пациенты',
            onClick: () => navigate(ROUTES.PATIENTS),
        },
        {
            key: ROUTES.ANALYSIS,
            icon: <ExperimentOutlined />,
            label: 'Анализ снимков',
            onClick: () => navigate(ROUTES.ANALYSIS),
        },
        {
            key: ROUTES.REPORTS_SYSTEM,
            icon: <FileTextOutlined />,
            label: 'Отчеты по системе',
            onClick: () => navigate(ROUTES.REPORTS_SYSTEM),
        },
        {
            key: ROUTES.REPORTS_PATIENTS,
            icon: <FileTextOutlined />,
            label: 'Отчеты пациентов',
            onClick: () => navigate(ROUTES.REPORTS_PATIENTS),
        },
        {
            key: ROUTES.SETTINGS,
            icon: <SettingOutlined />,
            label: 'Настройки',
            onClick: () => navigate(ROUTES.SETTINGS),
        },
    ]

    const getSelectedKey = () => {
        if (location.pathname.startsWith('/patients')) return ROUTES.PATIENTS
        return location.pathname
    }

    return (
        <Sider
            width={250}
            style={{
                overflow: 'auto',
                height: '100vh',
                position: 'fixed',
                left: 0,
                top: 0,
                bottom: 0,
            }}
        >
            <div
                style={{
                    height: 64,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                }}
            >
                <Typography.Title level={4} style={{ margin: 0, color: 'white' }}>
                    МедИИ
                </Typography.Title>
            </div>

            <Menu
                theme="dark"
                mode="inline"
                selectedKeys={[getSelectedKey()]}
                items={menuItems}
                style={{ marginTop: 16 }}
            />
        </Sider>
    )
}