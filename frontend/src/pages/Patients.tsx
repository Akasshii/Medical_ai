import { useEffect, useMemo, useState } from 'react'
import { Button, Card, Empty, Input, List, Space, Tag, Typography, Modal, Form, DatePicker, Select, message, Popconfirm } from 'antd'
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { calculateAge, formatDate } from '@/utils/formatters'
import { ROUTES } from '@/utils/constants'
import { patientsApi } from '@/api/patients.api'
import { Patient, CreatePatientDTO } from '@/types/patient'
import dayjs from 'dayjs'

const { Title, Text } = Typography

export const PatientsPage = () => {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [form] = Form.useForm()

  // Загрузка пациентов
  const loadPatients = async () => {
    try {
      setLoading(true)
      const data = await patientsApi.getPatients()
      setPatients(data)
    } catch (error) {
      message.error('Ошибка загрузки пациентов')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPatients()
  }, [])

  const filteredPatients = useMemo(() => {
    return patients.filter((patient) =>
      patient.fullName.toLowerCase().includes(search.toLowerCase())
    )
  }, [search, patients])

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase()

  // Открыть модальное окно
  const handleAddPatient = () => {
    setIsModalOpen(true)
  }

  // Закрыть модальное окно
  const handleCancel = () => {
    setIsModalOpen(false)
    form.resetFields()
  }

  // Создать пациента
  const handleSubmit = async (values: any) => {
    try {
      const patientData: CreatePatientDTO = {
        fullName: values.fullName,
        dateOfBirth: values.dateOfBirth.format('YYYY-MM-DD'),
        gender: values.gender,
        medicalRecordNumber: values.medicalRecordNumber,
        phone: values.phone,
        email: values.email,
        address: values.address,
        status: 'active',
      }

      await patientsApi.createPatient(patientData)
      message.success('Пациент успешно добавлен')
      handleCancel()
      loadPatients()
    } catch (error: any) {
      message.error(error?.response?.data?.error || 'Ошибка создания пациента')
      console.error(error)
    }
  }

  // Удалить пациента
  const handleDelete = async (id: string, name: string) => {
    try {
      await patientsApi.deletePatient(id)
      message.success(`Пациент ${name} удален`)
      loadPatients()
    } catch (error: any) {
      message.error(error?.response?.data?.error || 'Ошибка удаления пациента')
      console.error(error)
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <Title level={3} className="page-title">
            Пациенты
          </Title>
          <Text className="page-subtitle">Список пациентов и быстрый переход к карточке</Text>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleAddPatient}
          size="large"
        >
          Добавить пациента
        </Button>
      </div>

      <Input.Search
        placeholder="Поиск по имени"
        allowClear
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ marginBottom: 16, maxWidth: 360 }}
      />

      {filteredPatients.length === 0 ? (
        <Empty description={loading ? 'Загрузка...' : 'Пациенты не найдены'} />
      ) : (
        <List
          loading={loading}
          itemLayout="horizontal"
          dataSource={filteredPatients}
          renderItem={(patient) => (
            <List.Item style={{ padding: 0 }}>
              <Card
                className="medical-card patient-card"
                style={{ width: '100%' }}
                hoverable
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div
                    style={{ flex: 1, cursor: 'pointer' }}
                    onClick={() => navigate(`${ROUTES.PATIENTS}/${patient.id}`)}
                  >
                    <div className="patient-card-header">
                      <div className="patient-avatar">{getInitials(patient.fullName)}</div>
                      <div className="patient-info">
                        <div className="patient-name">{patient.fullName}</div>
                        <div className="patient-meta">
                          {calculateAge(patient.dateOfBirth)} лет • История № {patient.medicalRecordNumber}
                        </div>
                      </div>
                      <Tag className="status-badge status-active">
                        {patient.status === 'active' ? 'Активен' : 'Архив'}
                      </Tag>
                    </div>

                    <Space direction="vertical" size={8} style={{ marginTop: 12 }}>
                      <Text type="secondary">Дата рождения: {formatDate(patient.dateOfBirth)}</Text>
                      {patient.phone && <Text type="secondary">Телефон: {patient.phone}</Text>}
                      {patient.email && <Text type="secondary">Email: {patient.email}</Text>}
                    </Space>
                  </div>

                  <Popconfirm
                    title="Удалить пациента?"
                    description={`Вы уверены, что хотите удалить пациента ${patient.fullName}?`}
                    onConfirm={() => handleDelete(patient.id, patient.fullName)}
                    okText="Да"
                    cancelText="Нет"
                    okButtonProps={{ danger: true }}
                  >
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </Popconfirm>
                </div>
              </Card>
            </List.Item>
          )}
        />
      )}

      {/* Модальное окно для добавления пациента */}
      <Modal
        title="Добавить нового пациента"
        open={isModalOpen}
        onCancel={handleCancel}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          autoComplete="off"
        >
          <Form.Item
            label="ФИО"
            name="fullName"
            rules={[{ required: true, message: 'Введите ФИО пациента' }]}
          >
            <Input placeholder="Иванов Иван Иванович" />
          </Form.Item>

          <Form.Item
            label="Дата рождения"
            name="dateOfBirth"
            rules={[{ required: true, message: 'Выберите дату рождения' }]}
          >
            <DatePicker
              style={{ width: '100%' }}
              format="DD.MM.YYYY"
              placeholder="Выберите дату"
            />
          </Form.Item>

          <Form.Item
            label="Пол"
            name="gender"
            rules={[{ required: true, message: 'Выберите пол' }]}
          >
            <Select placeholder="Выберите пол">
              <Select.Option value="male">Мужской</Select.Option>
              <Select.Option value="female">Женский</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            label="Медицинский номер"
            name="medicalRecordNumber"
            rules={[{ required: true, message: 'Введите медицинский номер' }]}
          >
            <Input placeholder="MRN001" />
          </Form.Item>

          <Form.Item
            label="Телефон"
            name="phone"
          >
            <Input placeholder="+7 999 123 45 67" />
          </Form.Item>

          <Form.Item
            label="Email"
            name="email"
            rules={[{ type: 'email', message: 'Некорректный email' }]}
          >
            <Input placeholder="patient@example.com" />
          </Form.Item>

          <Form.Item
            label="Адрес"
            name="address"
          >
            <Input.TextArea rows={2} placeholder="Москва, ул. Ленина, 1" />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Space>
              <Button type="primary" htmlType="submit">
                Добавить
              </Button>
              <Button onClick={handleCancel}>
                Отмена
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
