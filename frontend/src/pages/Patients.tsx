import { useEffect, useMemo, useState } from 'react'
import { Button, Card, Empty, Input, List, Space, Tag, Typography, Modal, Form, DatePicker, Select, message, Popconfirm, Row, Col, Segmented } from 'antd'
import { PlusOutlined, DeleteOutlined, SearchOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { calculateAge, formatDate } from '@/utils/formatters'
import { ROUTES } from '@/utils/constants'
import { patientsApi } from '@/api/patients.api'
import { analysisApi } from '@/api/analysis.api'
import type { Patient, CreatePatientDTO } from '@/types/patient'
import type { AnalysisResult } from '@/types/analysis'
import dayjs, { type Dayjs } from 'dayjs'

const { Title, Text } = Typography

type FilterType = 'all' | 'withAnalyses' | 'withoutAnalyses'
type SortType = 'name-asc' | 'name-desc' | 'age-asc' | 'age-desc' | 'last-analysis'

export const PatientsPage = () => {
  const navigate = useNavigate()
  const [searchName, setSearchName] = useState('')
  const [searchBirthDate, setSearchBirthDate] = useState<Dayjs | null>(null)
  const [searchMedRecord, setSearchMedRecord] = useState('')
  const [filterType, setFilterType] = useState<FilterType>('all')
  const [sortType, setSortType] = useState<SortType>('name-asc')
  const [patients, setPatients] = useState<Patient[]>([])
  const [allAnalyses, setAllAnalyses] = useState<AnalysisResult[]>([])
  const [loading, setLoading] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [form] = Form.useForm()

  const loadPatients = async () => {
    try {
      setLoading(true)
      const [patientsData, analysesData] = await Promise.all([
        patientsApi.getPatients(),
        analysisApi.getAllAnalyses().catch(() => []),
      ])
      setPatients(patientsData)
      setAllAnalyses(analysesData || [])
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

  // Analysis count per patient
  const patientAnalysisMap = useMemo(() => {
    const map: Record<string, { count: number; lastDate: string | null }> = {}
    for (const a of allAnalyses) {
      if (!map[a.patientId]) {
        map[a.patientId] = { count: 0, lastDate: null }
      }
      map[a.patientId].count++
      if (!map[a.patientId].lastDate || a.createdAt > map[a.patientId].lastDate!) {
        map[a.patientId].lastDate = a.createdAt
      }
    }
    return map
  }, [allAnalyses])

  const withAnalysesCount = useMemo(() =>
    patients.filter((p) => (patientAnalysisMap[p.id]?.count ?? 0) > 0).length
  , [patients, patientAnalysisMap])

  const withoutAnalysesCount = useMemo(() =>
    patients.filter((p) => !patientAnalysisMap[p.id]?.count).length
  , [patients, patientAnalysisMap])

  const filteredPatients = useMemo(() => {
    let result = patients

    if (searchName) {
      result = result.filter((p) =>
        p.fullName.toLowerCase().includes(searchName.toLowerCase())
      )
    }
    if (searchBirthDate) {
      result = result.filter((p) =>
        dayjs(p.dateOfBirth).isSame(searchBirthDate, 'day')
      )
    }
    if (searchMedRecord) {
      result = result.filter((p) =>
        p.medicalRecordNumber?.toLowerCase().includes(searchMedRecord.toLowerCase())
      )
    }
    if (filterType === 'withAnalyses') {
      result = result.filter((p) => (patientAnalysisMap[p.id]?.count ?? 0) > 0)
    }
    if (filterType === 'withoutAnalyses') {
      result = result.filter((p) => !patientAnalysisMap[p.id]?.count)
    }

    // Sorting
    result = [...result].sort((a, b) => {
      switch (sortType) {
        case 'name-asc':
          return a.fullName.localeCompare(b.fullName, 'ru')
        case 'name-desc':
          return b.fullName.localeCompare(a.fullName, 'ru')
        case 'age-asc':
          return new Date(b.dateOfBirth).getTime() - new Date(a.dateOfBirth).getTime()
        case 'age-desc':
          return new Date(a.dateOfBirth).getTime() - new Date(b.dateOfBirth).getTime()
        case 'last-analysis': {
          const dateA = patientAnalysisMap[a.id]?.lastDate || ''
          const dateB = patientAnalysisMap[b.id]?.lastDate || ''
          return dateB.localeCompare(dateA)
        }
        default:
          return 0
      }
    })

    return result
  }, [patients, searchName, searchBirthDate, searchMedRecord, filterType, sortType, patientAnalysisMap])

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase()

  const handleAddPatient = () => {
    setIsModalOpen(true)
  }

  const handleCancel = () => {
    setIsModalOpen(false)
    form.resetFields()
  }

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

  const getAnalysisCountText = (count: number) => {
    if (count === 0) return 'Нет анализов'
    if (count === 1) return '1 анализ'
    if (count >= 2 && count <= 4) return `${count} анализа`
    return `${count} анализов`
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

      {/* Extended search */}
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={24} sm={8}>
          <Input
            placeholder="Поиск по ФИО"
            prefix={<SearchOutlined />}
            allowClear
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
          />
        </Col>
        <Col xs={24} sm={8}>
          <DatePicker
            placeholder="Дата рождения"
            format="DD.MM.YYYY"
            value={searchBirthDate}
            onChange={(date) => setSearchBirthDate(date)}
            style={{ width: '100%' }}
          />
        </Col>
        <Col xs={24} sm={8}>
          <Input
            placeholder="№ медкарты"
            allowClear
            value={searchMedRecord}
            onChange={(e) => setSearchMedRecord(e.target.value)}
          />
        </Col>
      </Row>

      {/* Segmented filter + sort */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Segmented
          value={filterType}
          onChange={(val) => setFilterType(val as FilterType)}
          options={[
            { label: `Все (${patients.length})`, value: 'all' },
            { label: `С анализами (${withAnalysesCount})`, value: 'withAnalyses' },
            { label: `Без анализов (${withoutAnalysesCount})`, value: 'withoutAnalyses' },
          ]}
        />
        <Select
          value={sortType}
          onChange={setSortType}
          style={{ minWidth: 220 }}
          options={[
            { value: 'name-asc', label: 'По ФИО (А-Я)' },
            { value: 'name-desc', label: 'По ФИО (Я-А)' },
            { value: 'age-asc', label: 'По возрасту ↑' },
            { value: 'age-desc', label: 'По возрасту ↓' },
            { value: 'last-analysis', label: 'По дате последнего анализа' },
          ]}
        />
      </div>

      {/* Counter */}
      <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
        Найдено: {filteredPatients.length} пациентов
      </Text>

      {filteredPatients.length === 0 ? (
        <Empty description={loading ? 'Загрузка...' : 'Пациенты не найдены'} />
      ) : (
        <List
          loading={loading}
          itemLayout="horizontal"
          dataSource={filteredPatients}
          renderItem={(patient) => {
            const analysisInfo = patientAnalysisMap[patient.id]
            const analysisCount = analysisInfo?.count ?? 0
            const lastAnalysisDate = analysisInfo?.lastDate

            return (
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

                      <Space size={16} style={{ marginTop: 12 }} wrap>
                        <Text type="secondary">Дата рождения: {formatDate(patient.dateOfBirth)}</Text>
                        <Text type="secondary">
                          {getAnalysisCountText(analysisCount)}
                        </Text>
                        {lastAnalysisDate && (
                          <Text type="secondary">
                            Последний: {formatDate(lastAnalysisDate)}
                          </Text>
                        )}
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
            )
          }}
        />
      )}

      {/* Modal for adding patient */}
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
