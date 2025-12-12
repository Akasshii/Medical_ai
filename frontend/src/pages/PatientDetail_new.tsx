import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Card, Col, Descriptions, message, Modal, Result, Row, Space, Tag, Typography } from 'antd'
import { DeleteOutlined, EditOutlined, ArrowLeftOutlined } from '@ant-design/icons'
import { calculateAge, formatDate } from '@/utils/formatters'
import { ROUTES } from '@/utils/constants'
import { patientsApi } from '@/api/patients.api'
import { Patient } from '@/types/patient'

const { Title, Text } = Typography
const { confirm } = Modal

export const PatientDetailPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [patient, setPatient] = useState<Patient | null>(null)
  const [loading, setLoading] = useState(true)

  const loadPatient = async () => {
    if (!id) return
    setLoading(true)
    try {
      const data = await patientsApi.getPatientById(id)
      setPatient(data)
    } catch (error) {
      message.error('Ошибка загрузки данных пациента')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPatient()
  }, [id])

  const handleDelete = () => {
    confirm({
      title: 'Удалить пациента?',
      content: `Вы уверены, что хотите удалить пациента ${patient?.fullName}? Это действие нельзя отменить.`,
      okText: 'Удалить',
      okType: 'danger',
      cancelText: 'Отмена',
      onOk: async () => {
        try {
          if (id) {
            await patientsApi.deletePatient(id)
            message.success('Пациент успешно удален')
            navigate(ROUTES.PATIENTS)
          }
        } catch (error: any) {
          message.error(error?.response?.data?.error || 'Ошибка при удалении пациента')
          console.error(error)
        }
      },
    })
  }

  if (loading) {
    return (
      <div className="page-container">
        <Card loading={true} />
      </div>
    )
  }

  if (!patient) {
    return (
      <Result
        status="404"
        title="Пациент не найден"
        subTitle="Проверьте корректность ссылки"
        extra={
          <Button type="primary" onClick={() => navigate(ROUTES.PATIENTS)}>
            Назад к списку
          </Button>
        }
      />
    )
  }

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate(ROUTES.PATIENTS)}
            style={{ marginBottom: 8 }}
          >
            Назад к списку
          </Button>
          <Title level={3} className="page-title">
            {patient.fullName}
          </Title>
          <Text className="page-subtitle">Карточка пациента и его исследования</Text>
        </div>
        <Space>
          <Button
            icon={<EditOutlined />}
            onClick={() => message.info('Функция редактирования в разработке')}
          >
            Редактировать
          </Button>
          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={handleDelete}
          >
            Удалить
          </Button>
        </Space>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={24}>
          <Card className="medical-card" title="Информация о пациенте" bordered={false}>
            <Descriptions column={{ xs: 1, sm: 2, md: 3 }} size="middle">
              <Descriptions.Item label="Возраст">{calculateAge(patient.dateOfBirth)} лет</Descriptions.Item>
              <Descriptions.Item label="Дата рождения">{formatDate(patient.dateOfBirth)}</Descriptions.Item>
              <Descriptions.Item label="Пол">{patient.gender === 'male' ? 'Мужской' : 'Женский'}</Descriptions.Item>
              <Descriptions.Item label="Медицинская карта">{patient.medicalRecordNumber}</Descriptions.Item>
              {patient.phone && <Descriptions.Item label="Телефон">{patient.phone}</Descriptions.Item>}
              {patient.email && <Descriptions.Item label="Email">{patient.email}</Descriptions.Item>}
              {patient.address && <Descriptions.Item label="Адрес" span={2}>{patient.address}</Descriptions.Item>}
              <Descriptions.Item label="Статус">
                <Tag className={`status-badge ${patient.status === 'active' ? 'status-active' : ''}`}>
                  {patient.status === 'active' ? 'Активен' : 'Архивный'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Создан">{formatDate(patient.createdAt)}</Descriptions.Item>
              {patient.lastVisit && <Descriptions.Item label="Последний визит">{formatDate(patient.lastVisit)}</Descriptions.Item>}
            </Descriptions>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
