import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card, Col, Descriptions, Empty, Result, Row, Space, Table, Tag, Typography, Button } from 'antd'
import { mockPatients, mockStudies } from '@/utils/mockData'
import { calculateAge, formatDate, formatDateTime } from '@/utils/formatters'
import { ROUTES, STUDY_STATUS_LABELS } from '@/utils/constants'

const { Title, Text } = Typography

export const PatientDetailPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  const patient = useMemo(() => mockPatients.find((p) => p.id === id), [id])
  const studies = useMemo(() => mockStudies.filter((study) => study.patientId === id), [id])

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

  const studyColumns = [
    {
      title: 'Дата',
      dataIndex: 'studyDate',
      render: (value: string) => formatDateTime(value),
    },
    {
      title: 'Модальность',
      dataIndex: 'modality',
    },
    {
      title: 'Зона',
      dataIndex: 'bodyPart',
    },
    {
      title: 'Статус',
      dataIndex: 'status',
      render: (status: string) => <Tag color="blue">{STUDY_STATUS_LABELS[status as keyof typeof STUDY_STATUS_LABELS]}</Tag>,
    },
    {
      title: 'Описание',
      dataIndex: 'description',
      width: '40%',
    },
  ]

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={3} className="page-title">
          {patient.fullName}
        </Title>
        <Text className="page-subtitle">Карточка пациента и его исследования</Text>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card className="medical-card" title="Информация о пациенте" bordered={false}>
            <Descriptions column={1} size="middle">
              <Descriptions.Item label="Возраст">{calculateAge(patient.dateOfBirth)}</Descriptions.Item>
              <Descriptions.Item label="Дата рождения">{formatDate(patient.dateOfBirth)}</Descriptions.Item>
              <Descriptions.Item label="История">{patient.medicalRecordNumber}</Descriptions.Item>
              {patient.phone && <Descriptions.Item label="Телефон">{patient.phone}</Descriptions.Item>}
              {patient.email && <Descriptions.Item label="Email">{patient.email}</Descriptions.Item>}
              {patient.address && <Descriptions.Item label="Адрес">{patient.address}</Descriptions.Item>}
              <Descriptions.Item label="Статус">
                <Tag className="status-badge status-active">Активен</Tag>
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        <Col xs={24} lg={14}>
          <Card
            className="medical-card"
            title="Исследования пациента"
            bordered={false}
            extra={
              <Space>
                <Text type="secondary">Всего: {studies.length}</Text>
              </Space>
            }
          >
            {studies.length === 0 ? (
              <Empty description="Нет исследований" />
            ) : (
              <Table
                dataSource={studies}
                columns={studyColumns}
                rowKey="id"
                pagination={false}
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  )
}

