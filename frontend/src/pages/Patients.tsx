import { useMemo, useState } from 'react'
import { Card, Empty, Input, List, Space, Tag, Typography } from 'antd'
import { useNavigate } from 'react-router-dom'
import { mockPatients } from '@/utils/mockData'
import { calculateAge, formatDate } from '@/utils/formatters'
import { ROUTES } from '@/utils/constants'

const { Title, Text } = Typography

export const PatientsPage = () => {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')

  const filteredPatients = useMemo(() => {
    return mockPatients.filter((patient) =>
      patient.fullName.toLowerCase().includes(search.toLowerCase())
    )
  }, [search])

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase()

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={3} className="page-title">
          Пациенты
        </Title>
        <Text className="page-subtitle">Список пациентов и быстрый переход к карточке</Text>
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
                  <Tag className="status-badge status-active">Активен</Tag>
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
    </div>
  )
}

