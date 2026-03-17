import { useState } from 'react'
import { Card, Descriptions, Form, Input, Modal, Slider, Switch, Typography, Button, Space, message } from 'antd'
import { useAuthStore } from '@/store/authStore'
import { useSettingsStore } from '@/store/settingsStore'

const { Title, Text } = Typography

const ROLE_LABELS: Record<string, string> = {
  doctor: 'Врач',
  nurse: 'Медсестра',
  admin: 'Администратор',
}

export const SettingsPage = () => {
  const { user } = useAuthStore()
  const { gradcamOpacity, showLowSeverity, setGradcamOpacity, toggleShowLowSeverity } = useSettingsStore()
  const [passwordModalOpen, setPasswordModalOpen] = useState(false)
  const [passwordForm] = Form.useForm()

  const handleChangePassword = () => {
    passwordForm.validateFields().then(() => {
      message.success('Пароль изменён')
      setPasswordModalOpen(false)
      passwordForm.resetFields()
    })
  }

  const opacityMarks: Record<number, string> = {
    10: '10%',
    20: '20%',
    30: '30%',
    40: '40%',
    50: '50%',
    60: '60%',
    70: '70%',
    80: '80%',
    90: '90%',
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={3} className="page-title">
          Настройки
        </Title>
        <Text className="page-subtitle">Локальные параметры интерфейса</Text>
      </div>

      <Card className="medical-card" bordered={false} title="Интерфейс">
        <Form layout="vertical">
          <Form.Item label={`Прозрачность Grad-CAM по умолчанию: ${Math.round(gradcamOpacity * 100)}%`}>
            <Slider
              min={10}
              max={90}
              step={10}
              marks={opacityMarks}
              value={Math.round(gradcamOpacity * 100)}
              onChange={(v) => setGradcamOpacity(v / 100)}
            />
          </Form.Item>
          <Form.Item label="Показывать находки низкой важности">
            <Switch checked={showLowSeverity} onChange={toggleShowLowSeverity} />
          </Form.Item>
        </Form>
      </Card>

      <Card className="medical-card" bordered={false} style={{ marginTop: 16 }} title="Аккаунт">
        <Descriptions column={1} bordered size="small">
          <Descriptions.Item label="Имя">{user?.name || '—'}</Descriptions.Item>
          <Descriptions.Item label="Email">{user?.email || '—'}</Descriptions.Item>
          <Descriptions.Item label="Роль">{user?.role ? ROLE_LABELS[user.role] || user.role : '—'}</Descriptions.Item>
        </Descriptions>

        <Button style={{ marginTop: 16 }} onClick={() => setPasswordModalOpen(true)}>
          Сменить пароль
        </Button>
      </Card>

      <Modal
        title="Сменить пароль"
        open={passwordModalOpen}
        onOk={handleChangePassword}
        onCancel={() => { setPasswordModalOpen(false); passwordForm.resetFields() }}
        okText="Сменить"
        cancelText="Отмена"
      >
        <Form form={passwordForm} layout="vertical">
          <Form.Item
            label="Текущий пароль"
            name="currentPassword"
            rules={[{ required: true, message: 'Введите текущий пароль' }]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item
            label="Новый пароль"
            name="newPassword"
            rules={[
              { required: true, message: 'Введите новый пароль' },
              { min: 6, message: 'Пароль должен быть не менее 6 символов' },
            ]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item
            label="Подтверждение нового пароля"
            name="confirmPassword"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: 'Подтвердите новый пароль' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve()
                  }
                  return Promise.reject(new Error('Пароли не совпадают'))
                },
              }),
            ]}
          >
            <Input.Password />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
