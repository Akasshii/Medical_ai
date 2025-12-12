import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Card,
  Col,
  Descriptions,
  Result,
  Row,
  Tag,
  Typography,
  Button,
  Tabs,
  Empty,
  Space,
  Timeline,
  Upload,
  message,
  Image,
  Divider,
} from 'antd'
import {
  ArrowLeftOutlined,
  CalendarOutlined,
  MedicineBoxOutlined,
  FileImageOutlined,
  UploadOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { Patient } from '@/types/patient'
import { patientsApi } from '@/api/patients.api'
import { uploadApi, MedicalImage } from '@/api/upload.api'
import { calculateAge, formatDate } from '@/utils/formatters'
import { ROUTES } from '@/utils/constants'

const { Title, Text } = Typography

export const PatientDetailNewPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [patient, setPatient] = useState<Patient | null>(null)
  const [images, setImages] = useState<MedicalImage[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    loadPatient()
    loadImages()
  }, [id])

  const loadPatient = async () => {
    if (!id) return

    try {
      setLoading(true)
      const data = await patientsApi.getPatientById(id)
      setPatient(data)
    } catch (error) {
      console.error('Ошибка загрузки пациента:', error)
      message.error('Не удалось загрузить данные пациента')
    } finally {
      setLoading(false)
    }
  }

  const loadImages = async () => {
    if (!id) return

    try {
      const data = await uploadApi.getPatientImages(id)
      setImages(data || [])
    } catch (error) {
      console.error('Ошибка загрузки изображений:', error)
      setImages([]) // Устанавливаем пустой массив при ошибке
    }
  }

  const handleUpload = async (file: File) => {
    if (!id) return false

    setUploading(true)
    try {
      await uploadApi.uploadImage(file, id, 'xray', 'Рентгеновский снимок')
      message.success('Изображение успешно загружено')
      loadImages() // Перезагружаем список изображений
      return false
    } catch (error: any) {
      message.error(error?.response?.data?.error || 'Ошибка загрузки изображения')
      return false
    } finally {
      setUploading(false)
    }
  }

  if (loading) {
    return (
      <div className="page-container">
        <Card loading />
      </div>
    )
  }

  if (!patient) {
    return (
      <div className="page-container">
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
      </div>
    )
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
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate(ROUTES.PATIENTS)}
          style={{ marginBottom: 16 }}
        >
          Назад к списку
        </Button>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
          <div
            className="patient-avatar"
            style={{ width: 80, height: 80, fontSize: 32 }}
          >
            {getInitials(patient.fullName)}
          </div>

          <div style={{ flex: 1 }}>
            <Title level={2} style={{ margin: 0 }}>
              {patient.fullName}
            </Title>
            <Space size="middle" style={{ marginTop: 8 }}>
              <Text type="secondary">
                <UserOutlined /> {calculateAge(patient.dateOfBirth)} лет
              </Text>
              <Text type="secondary">
                <CalendarOutlined /> {formatDate(patient.dateOfBirth)}
              </Text>
              <Text type="secondary">
                <MedicineBoxOutlined /> {patient.medicalRecordNumber}
              </Text>
            </Space>
            <div style={{ marginTop: 8 }}>
              <Tag className="status-badge status-active">
                {patient.status === 'active' ? 'Активен' : 'Архив'}
              </Tag>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        defaultActiveKey="info"
        items={[
          {
            key: 'info',
            label: 'Общая информация',
            children: (
              <Row gutter={[16, 16]}>
                <Col xs={24} lg={12}>
                  <Card
                    className="medical-card"
                    title="Персональные данные"
                    bordered={false}
                  >
                    <Descriptions column={1} size="middle">
                      <Descriptions.Item label="ФИО">
                        {patient.fullName}
                      </Descriptions.Item>
                      <Descriptions.Item label="Возраст">
                        {calculateAge(patient.dateOfBirth)} лет
                      </Descriptions.Item>
                      <Descriptions.Item label="Дата рождения">
                        {formatDate(patient.dateOfBirth)}
                      </Descriptions.Item>
                      <Descriptions.Item label="Пол">
                        {patient.gender === 'male' ? 'Мужской' : 'Женский'}
                      </Descriptions.Item>
                      <Descriptions.Item label="Медицинский номер">
                        {patient.medicalRecordNumber}
                      </Descriptions.Item>
                    </Descriptions>
                  </Card>
                </Col>

                <Col xs={24} lg={12}>
                  <Card
                    className="medical-card"
                    title="Контактная информация"
                    bordered={false}
                  >
                    <Descriptions column={1} size="middle">
                      {patient.phone && (
                        <Descriptions.Item label="Телефон">
                          {patient.phone}
                        </Descriptions.Item>
                      )}
                      {patient.email && (
                        <Descriptions.Item label="Email">
                          {patient.email}
                        </Descriptions.Item>
                      )}
                      {patient.address && (
                        <Descriptions.Item label="Адрес">
                          {patient.address}
                        </Descriptions.Item>
                      )}
                      {!patient.phone && !patient.email && !patient.address && (
                        <Empty
                          description="Контактная информация не указана"
                          image={Empty.PRESENTED_IMAGE_SIMPLE}
                        />
                      )}
                    </Descriptions>
                  </Card>
                </Col>
              </Row>
            ),
          },
          {
            key: 'history',
            label: 'История визитов',
            children: (
              <Card className="medical-card" bordered={false}>
                <Timeline
                  items={[
                    {
                      color: 'blue',
                      children: (
                        <div>
                          <Text strong>Первичный прием</Text>
                          <br />
                          <Text type="secondary">
                            {formatDate(patient.createdAt)}
                          </Text>
                        </div>
                      ),
                    },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'images',
            label: (
              <span>
                <FileImageOutlined /> Рентгеновские снимки
              </span>
            ),
            children: (
              <Card className="medical-card" bordered={false}>
                <Space direction="vertical" size="large" style={{ width: '100%' }}>
                  <Upload.Dragger
                    name="file"
                    multiple
                    accept="image/*,.dcm"
                    beforeUpload={handleUpload}
                    showUploadList={true}
                    disabled={uploading}
                  >
                    <p className="ant-upload-drag-icon">
                      <UploadOutlined style={{ fontSize: 48, color: '#1890ff' }} />
                    </p>
                    <p className="ant-upload-text">
                      Нажмите или перетащите файлы для загрузки
                    </p>
                    <p className="ant-upload-hint">
                      Поддерживаются изображения и DICOM файлы (.dcm)
                    </p>
                  </Upload.Dragger>

                  <Divider>Загруженные снимки ({images.length})</Divider>

                  {images.length > 0 ? (
                    <Image.PreviewGroup>
                      <Row gutter={[16, 16]}>
                        {images.map((img) => (
                          <Col key={img.id} xs={24} sm={12} md={8} lg={6}>
                            <div style={{ position: 'relative' }}>
                              <Image
                                src={uploadApi.getImageUrl(img.id)}
                                alt={img.fileName}
                                style={{ width: '100%', height: 200, objectFit: 'cover' }}
                              />
                              <div style={{ marginTop: 8, fontSize: 12 }}>
                                <Text type="secondary">{img.fileName}</Text>
                                <br />
                                <Text type="secondary">
                                  {formatDate(img.createdAt)}
                                </Text>
                              </div>
                            </div>
                          </Col>
                        ))}
                      </Row>
                    </Image.PreviewGroup>
                  ) : (
                    <Empty
                      description="Рентгеновские снимки не загружены"
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                    />
                  )}
                </Space>
              </Card>
            ),
          },
          {
            key: 'analysis',
            label: 'AI Анализ снимков',
            children: (
              <Card className="medical-card" bordered={false}>
                {images.length > 0 ? (
                  <Space direction="vertical" size="large" style={{ width: '100%' }}>
                    <Card
                      type="inner"
                      title="🤖 AI Анализ (демо - в разработке)"
                      style={{ background: '#f6f9fc' }}
                    >
                      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                        <div>
                          <Text strong style={{ fontSize: 16 }}>Предварительный диагноз:</Text>
                          <div style={{ marginTop: 8, padding: 12, background: 'white', borderRadius: 4 }}>
                            <Text>
                              На рентгенограмме визуализируются нормальные анатомические структуры.
                              Костная ткань без видимых патологических изменений.
                              Суставные щели не изменены.
                            </Text>
                          </div>
                        </div>

                        <div>
                          <Text strong style={{ fontSize: 16 }}>Обнаруженные особенности:</Text>
                          <ul style={{ marginTop: 8, marginLeft: 20 }}>
                            <li>✓ Четкая визуализация костных структур</li>
                            <li>✓ Нормальная плотность костной ткани</li>
                            <li>✓ Отсутствие признаков воспаления</li>
                          </ul>
                        </div>

                        <div>
                          <Text strong style={{ fontSize: 16 }}>Рекомендации:</Text>
                          <div style={{ marginTop: 8, padding: 12, background: '#e6f7ff', borderRadius: 4, border: '1px solid #91d5ff' }}>
                            <Text>
                              Продолжить наблюдение. Повторное исследование через 6 месяцев при наличии жалоб.
                            </Text>
                          </div>
                        </div>

                        <div style={{ marginTop: 16, padding: 12, background: '#fff7e6', borderRadius: 4, border: '1px solid #ffd591' }}>
                          <Text type="warning" style={{ fontSize: 12 }}>
                            ⚠️ Это демонстрационный AI-анализ. Функция находится в разработке.
                            Реальные медицинские заключения должны быть подтверждены врачом-специалистом.
                          </Text>
                        </div>
                      </Space>
                    </Card>
                  </Space>
                ) : (
                  <Empty
                    description="Загрузите рентгеновские снимки для AI-анализа"
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                  >
                    <Text type="secondary">
                      После загрузки снимков на вкладке "Рентгеновские снимки",
                      здесь появится автоматический AI-анализ изображений
                    </Text>
                  </Empty>
                )}
              </Card>
            ),
          },
        ]}
      />
    </div>
  )
}
