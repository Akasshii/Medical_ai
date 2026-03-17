import { Card, Descriptions, Space, Typography, Avatar, Table, Tag } from 'antd'
import { UserOutlined } from '@ant-design/icons'
import { useAuthStore } from '@/store/authStore'
import { APP_NAME } from '@/utils/constants'

const { Title, Text } = Typography

const ROLE_LABELS: Record<string, string> = {
  doctor: 'Врач',
  nurse: 'Медсестра',
  admin: 'Администратор',
}

const modelColumns = [
  { title: 'Модель', dataIndex: 'model', key: 'model' },
  { title: 'Архитектура', dataIndex: 'architecture', key: 'architecture' },
  { title: 'Задача', dataIndex: 'task', key: 'task' },
  {
    title: 'AUC',
    dataIndex: 'auc',
    key: 'auc',
    render: (v: number) => <Tag color="blue">{v}</Tag>,
  },
]

const modelData = [
  { key: '1', model: 'TypeClassifier', architecture: 'ResNet50', task: 'Классификация типа снимка', auc: 0.9999 },
  { key: '2', model: 'ChestPathology', architecture: 'DenseNet121', task: '14 патологий грудной клетки', auc: 0.9127 },
  { key: '3', model: 'BonePathology', architecture: 'DenseNet169', task: 'Патология костей + часть тела', auc: 0.892 },
]

const technologies = ['React', 'Go (Gin)', 'FastAPI', 'PyTorch', 'PostgreSQL', 'Docker']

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
            <Text type="secondary">{user?.role ? ROLE_LABELS[user.role] || user.role : 'Роль'}</Text>
          </Space>
        </Space>

        <Descriptions column={2} style={{ marginTop: 24 }}>
          <Descriptions.Item label="ID">{user?.id || '—'}</Descriptions.Item>
          <Descriptions.Item label="Роль">{user?.role ? ROLE_LABELS[user.role] || user.role : '—'}</Descriptions.Item>
          <Descriptions.Item label="Создан">{user?.createdAt ? new Date(user.createdAt).toLocaleString() : '—'}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card className="medical-card" bordered={false} style={{ marginTop: 16 }} title="О системе Medical AI">
        <Descriptions column={1} bordered size="small" style={{ marginBottom: 16 }}>
          <Descriptions.Item label="Версия">1.0.0</Descriptions.Item>
          <Descriptions.Item label="Описание">
            Система автоматического анализа рентгеновских снимков с использованием глубокого обучения и визуализацией Grad-CAM
          </Descriptions.Item>
          <Descriptions.Item label="Технологии">
            <Space wrap>
              {technologies.map((t) => (
                <Tag key={t} color="blue">{t}</Tag>
              ))}
            </Space>
          </Descriptions.Item>
        </Descriptions>

        <Title level={5}>Модели</Title>
        <Table
          columns={modelColumns}
          dataSource={modelData}
          pagination={false}
          size="small"
          bordered
        />
      </Card>
    </div>
  )
}
