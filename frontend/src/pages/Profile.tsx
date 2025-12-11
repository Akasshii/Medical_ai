import { Card, Descriptions, Space, Typography, Avatar, Button } from 'antd'
import { UserOutlined } from '@ant-design/icons'
import { useAuthStore } from '@/store/authStore'
import { APP_NAME } from '@/utils/constants'

const { Title, Text } = Typography

export const ProfilePage = () => {
  const { user } = useAuthStore()

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={3} className="page-title">
          Профиль
        </Title>
        <Text className="page-subtitle">{APP_NAME}</Text>
      </div>

      <Card className="medical-card" bordered={false}>
        <Space align="center" size={16}>
          <Avatar size={72} icon={<UserOutlined />} />
          <Space direction="vertical" size={4}>
            <Title level={4} style={{ margin: 0 }}>
              {user?.name || 'Пользователь'}
            </Title>
            <Text type="secondary">{user?.email || 'email@example.com'}</Text>
            <Text type="secondary">{user?.role || 'Роль'}</Text>
          </Space>
        </Space>

        <Descriptions column={2} style={{ marginTop: 24 }}>
          <Descriptions.Item label="ID">{user?.id || '—'}</Descriptions.Item>
          <Descriptions.Item label="Роль">{user?.role || '—'}</Descriptions.Item>
          <Descriptions.Item label="Создан">{user?.createdAt ? new Date(user.createdAt).toLocaleString() : '—'}</Descriptions.Item>
        </Descriptions>

        <Button type="primary" style={{ marginTop: 16 }}>
          Редактировать профиль
        </Button>
      </Card>
    </div>
  )
}

