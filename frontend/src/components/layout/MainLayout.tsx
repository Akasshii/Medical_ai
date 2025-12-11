import { FC, ReactNode } from 'react'
import { Layout } from 'antd'
import { Header } from './Header'
import { Sidebar } from './Sidebar'

const { Content } = Layout

interface MainLayoutProps {
    children: ReactNode
}

export const MainLayout: FC<MainLayoutProps> = ({ children }) => {
    return (
        <Layout style={{ minHeight: '100vh' }}>
            <Sidebar />
            <Layout style={{ marginLeft: 250 }}>
                <Header />
                <Content style={{ margin: '24px 24px 0', overflow: 'initial' }}>
                    <div className="page-container">{children}</div>
                </Content>
            </Layout>
        </Layout>
    )
}