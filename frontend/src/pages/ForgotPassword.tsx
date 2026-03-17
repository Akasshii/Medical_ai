import { useState } from 'react'
import { Button, Card, Form, Input, Space, Typography, message } from 'antd'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/utils/constants'

const { Title, Text } = Typography

export const ForgotPasswordPage = () => {
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (_values: { email: string }) => {
    setLoading(true)
    // UI-заглушка — реальной отправки нет
    setTimeout(() => {
      message.success('Инструкции отправлены на указанный email')
      setSent(true)
      setLoading(false)
    }, 800)
  }

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        padding: 24,
        background: 'linear-gradient(135deg, #e6f7ff 0%, #f9f0ff 100%)',
      }}
    >
      <Card className="medical-card" style={{ width: 420 }}>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div style={{ textAlign: 'center' }}>
            <Title level={3} style={{ marginBottom: 4 }}>
              Восстановление пароля
            </Title>
            <Text type="secondary">
              Введите email, привязанный к вашему аккаунту
            </Text>
          </div>
          {!sent ? (
            <Form layout="vertical" onFinish={handleSubmit}>
              <Form.Item
                label="Email"
                name="email"
                rules={[
                  { required: true, message: 'Введите email' },
                  { type: 'email', message: 'Некорректный формат email' },
                ]}
              >
                <Input placeholder="doctor@example.com" />
              </Form.Item>
              <Button type="primary" htmlType="submit" block loading={loading}>
                Отправить ссылку для сброса
              </Button>
            </Form>
          ) : (
            <div style={{ textAlign: 'center' }}>
              <Text>
                Если аккаунт с указанным email существует, вы получите письмо с инструкциями по сбросу пароля.
              </Text>
            </div>
          )}
          <div style={{ textAlign: 'center' }}>
            <Link to={ROUTES.LOGIN}>← Вернуться к входу</Link>
          </div>
        </Space>
      </Card>
    </div>
  )
}
