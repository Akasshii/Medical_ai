import { Card, Form, Input, Switch, Typography, Space, Button } from 'antd'

const { Title, Text } = Typography

export const SettingsPage = () => {
  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={3} className="page-title">
          Настройки
        </Title>
        <Text className="page-subtitle">Локальные параметры интерфейса</Text>
      </div>

      <Card className="medical-card" bordered={false} title="Уведомления">
        <Form layout="vertical">
          <Form.Item label="Уведомления об анализе">
            <Switch defaultChecked />
          </Form.Item>
          <Form.Item label="Уведомления о сбоях">
            <Switch />
          </Form.Item>
        </Form>
      </Card>

      <Card className="medical-card" bordered={false} style={{ marginTop: 16 }} title="Интерфейс">
        <Form layout="vertical">
          <Form.Item label="Язык">
            <Input value="Русский" readOnly />
          </Form.Item>
          <Form.Item label="Тема">
            <Input value="Светлая" readOnly />
          </Form.Item>
        </Form>

        <Space style={{ marginTop: 12 }}>
          <Button type="primary">Сохранить</Button>
          <Button>Отмена</Button>
        </Space>
      </Card>
    </div>
  )
}

