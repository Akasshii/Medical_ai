import { useState } from 'react'
import { Button, Card, Form, Input, Space, Typography, message } from 'antd'
import { useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { authApi } from '@/api/auth.api'
import { ROUTES } from '@/utils/constants'

const { Title, Text } = Typography

export const LoginPage = () => {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (values: { email: string; password: string }) => {
    setLoading(true)
    try {
      const response = await authApi.login({
        email: values.email,
        password: values.password,
      })

      setAuth(response.user, response.token)
      message.success('Успешный вход')
      navigate(ROUTES.DASHBOARD)
    } catch (error: any) {
      console.error('Login error:', error)
      message.error(error.response?.data?.error || 'Ошибка входа')
    } finally {
      setLoading(false)
    }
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
              Вход в систему
            </Title>
            <Text type="secondary">Используйте учетные данные для демонстрации</Text>
          </div>
          <Form layout="vertical" onFinish={handleSubmit}>
            <Form.Item
              label="Email"
              name="email"
              rules={[{ required: true, message: 'Введите email' }]}
            >
              <Input placeholder="doctor@example.com" />
            </Form.Item>
            <Form.Item
              label="Пароль"
              name="password"
              rules={[{ required: true, message: 'Введите пароль' }]}
            >
              <Input.Password placeholder="••••••••" />
            </Form.Item>
            <div style={{ textAlign: 'right', marginBottom: 12 }}>
              <Link to={ROUTES.FORGOT_PASSWORD}>Забыли пароль?</Link>
            </div>
            <Button type="primary" htmlType="submit" block loading={loading}>
              Войти
            </Button>
          </Form>
          <div style={{ textAlign: 'center' }}>
            <Link to={ROUTES.REGISTER}>Нет аккаунта? Зарегистрироваться →</Link>
          </div>
        </Space>
      </Card>
    </div>
  )
}

