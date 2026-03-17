import { useState } from 'react'
import { Button, Card, Form, Input, Select, Space, Typography, message } from 'antd'
import { useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { authApi } from '@/api/auth.api'
import { ROUTES } from '@/utils/constants'

const { Title, Text } = Typography

export const RegisterPage = () => {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (values: {
    name: string
    email: string
    password: string
    confirmPassword: string
    role: string
  }) => {
    setLoading(true)
    try {
      const response = await authApi.register({
        name: values.name,
        email: values.email,
        password: values.password,
        role: values.role,
      })

      setAuth(response.user, response.token)
      message.success('Регистрация успешна')
      navigate(ROUTES.DASHBOARD)
    } catch (error: any) {
      console.error('Register error:', error)
      message.error(error.response?.data?.error || 'Ошибка регистрации')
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
              Регистрация
            </Title>
            <Text type="secondary">Создайте учетную запись для работы в системе</Text>
          </div>
          <Form layout="vertical" onFinish={handleSubmit}>
            <Form.Item
              label="ФИО"
              name="name"
              rules={[{ required: true, message: 'Введите ФИО' }]}
            >
              <Input placeholder="Иванов Иван Иванович" />
            </Form.Item>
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
            <Form.Item
              label="Пароль"
              name="password"
              rules={[
                { required: true, message: 'Введите пароль' },
                { min: 6, message: 'Пароль должен быть не менее 6 символов' },
              ]}
            >
              <Input.Password placeholder="Минимум 6 символов" />
            </Form.Item>
            <Form.Item
              label="Подтверждение пароля"
              name="confirmPassword"
              dependencies={['password']}
              rules={[
                { required: true, message: 'Подтвердите пароль' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('password') === value) {
                      return Promise.resolve()
                    }
                    return Promise.reject(new Error('Пароли не совпадают'))
                  },
                }),
              ]}
            >
              <Input.Password placeholder="Повторите пароль" />
            </Form.Item>
            <Form.Item
              label="Роль"
              name="role"
              rules={[{ required: true, message: 'Выберите роль' }]}
            >
              <Select placeholder="Выберите роль">
                <Select.Option value="doctor">Врач</Select.Option>
                <Select.Option value="nurse">Медсестра</Select.Option>
              </Select>
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              Зарегистрироваться
            </Button>
          </Form>
          <div style={{ textAlign: 'center' }}>
            <Link to={ROUTES.LOGIN}>Уже есть аккаунт? Войти →</Link>
          </div>
        </Space>
      </Card>
    </div>
  )
}
