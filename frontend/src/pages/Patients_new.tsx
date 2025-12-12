import { useEffect, useMemo, useState } from 'react'
import { Button, Card, DatePicker, Empty, Form, Input, List, message, Modal, Select, Space, Tag, Typography } from 'antd'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons'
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

  const loadPatients = async () => {
    setLoading(true)
    try {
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
  }, [patients, search])

  const handleCreatePatient = async (values: any) => {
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
      setIsModalOpen(false)
      form.resetFields()
      loadPatients()
    } catch (error: any) {
      message.error(error?.response?.data?.error || 'Ошибка при создании пациента')
      console.error(error)
    }
  }

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase()

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <Title level={3} className="page-title">
            Пациенты
          </Title>
          <Text className="page-subtitle">Список пациентов и быстрый переход к карточке</Text>
        </div>
        <Space>
          <Button
            icon={<ReloadOutlined />}
            onClick={loadPatients}
            loading={loading}
          >
            Обновить
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setIsModalOpen(true)}
          >
            Добавить пациента
          </Button>
        </Space>
      </div>

      <Input.Search
        placeholder="Поиск по имени"
        allowClear
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ marginBottom: 16, maxWidth: 360 }}
      />

      {filteredPatients.length === 0 ? (
        <Empty description="Пациенты не найдены" />
      ) : (
        <List
          loading={loading}
          itemLayout="horizontal"
          dataSource={filteredPatients}
          renderItem={(patient) => (
            <List.Item style={{ padding: 0 }}>
              <Card
                className="medical-card patient-card medical-card-clickable"
                style={{ width: '100%' }}
                onClick={() => navigate(`${ROUTES.PATIENTS}/${patient.id}`)}
                hoverable
              >
                <div className="patient-card-header">
                  <div className="patient-avatar">{getInitials(patient.fullName)}</div>
                  <div className="patient-info">
                    <div className="patient-name">{patient.fullName}</div>
                    <div className="patient-meta">
                      {calculateAge(patient.dateOfBirth)} лет • История № {patient.medicalRecordNumber}
                    </div>
                  </div>
                  <Tag className={`status-badge ${patient.status === 'active' ? 'status-active' : ''}`}>
                    {patient.status === 'active' ? 'Активен' : 'Архивный'}
                  </Tag>
                </div>

                <Space direction="vertical" size={8}>
                  <Text type="secondary">Дата рождения: {formatDate(patient.dateOfBirth)}</Text>
                  {patient.phone && <Text type="secondary">Телефон: {patient.phone}</Text>}
                  {patient.email && <Text type="secondary">Email: {patient.email}</Text>}
                </Space>
              </Card>
            </List.Item>
          )}
        />
      )}

      <Modal
        title="Добавить нового пациента"
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false)
          form.resetFields()
        }}
        onOk={() => form.submit()}
        okText="Добавить"
        cancelText="Отмена"
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreatePatient}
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
            label="Номер медицинской карты"
            name="medicalRecordNumber"
            rules={[{ required: true, message: 'Введите номер медицинской карты' }]}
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
            rules={[{ type: 'email', message: 'Введите корректный email' }]}
          >
            <Input placeholder="patient@example.com" />
          </Form.Item>

          <Form.Item
            label="Адрес"
            name="address"
          >
            <Input.TextArea rows={2} placeholder="Москва, ул. Ленина, д. 1" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
