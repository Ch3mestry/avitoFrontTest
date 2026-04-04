import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Typography,
  Button,
  Image,
  Descriptions,
  Tag,
  Alert,
  Spin,
  Space,
  Breadcrumb,
  Card,
  Row,
  Col,
} from 'antd';
import { EditOutlined, ArrowLeftOutlined, WarningOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useItem } from '../../hooks/useItems';
import { CATEGORY_LABELS } from '../../types';
import type { AutoParams, ElectronicsParams, RealEstateParams, Category } from '../../types';

const TRANSMISSION_LABELS: Record<string, string> = {
  automatic: 'Автоматическая',
  manual: 'Механическая',
};

const CONDITION_LABELS: Record<string, string> = {
  new: 'Новый',
  used: 'Б/у',
};

const RE_TYPE_LABELS: Record<string, string> = {
  flat: 'Квартира',
  house: 'Дом',
  room: 'Комната',
};

const ELECTRONICS_TYPE_LABELS: Record<string, string> = {
  phone: 'Телефон',
  laptop: 'Ноутбук',
  misc: 'Другое',
};

function getEmptyFields(item: { description?: string; params: Record<string, unknown> }): string[] {
  const empty: string[] = [];
  if (!item.description) empty.push('Описание');
  const params = item.params;
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      empty.push(key);
    }
  });
  return empty;
}

function renderParams(category: Category, params: Record<string, unknown>) {
  const items: { label: string; value: string }[] = [];

  if (category === 'auto') {
    const p = params as AutoParams;
    if (p.brand) items.push({ label: 'Марка', value: p.brand });
    if (p.model) items.push({ label: 'Модель', value: p.model });
    if (p.yearOfManufacture) items.push({ label: 'Год выпуска', value: String(p.yearOfManufacture) });
    if (p.transmission) items.push({ label: 'КПП', value: TRANSMISSION_LABELS[p.transmission] || p.transmission });
    if (p.mileage) items.push({ label: 'Пробег', value: `${p.mileage.toLocaleString('ru-RU')} км` });
    if (p.enginePower) items.push({ label: 'Мощность', value: `${p.enginePower} л.с.` });
  } else if (category === 'real_estate') {
    const p = params as RealEstateParams;
    if (p.type) items.push({ label: 'Тип', value: RE_TYPE_LABELS[p.type] || p.type });
    if (p.address) items.push({ label: 'Адрес', value: p.address });
    if (p.area) items.push({ label: 'Площадь', value: `${p.area} м²` });
    if (p.floor) items.push({ label: 'Этаж', value: String(p.floor) });
  } else if (category === 'electronics') {
    const p = params as ElectronicsParams;
    if (p.type) items.push({ label: 'Тип', value: ELECTRONICS_TYPE_LABELS[p.type] || p.type });
    if (p.brand) items.push({ label: 'Бренд', value: p.brand });
    if (p.model) items.push({ label: 'Модель', value: p.model });
    if (p.condition) items.push({ label: 'Состояние', value: CONDITION_LABELS[p.condition] || p.condition });
    if (p.color) items.push({ label: 'Цвет', value: p.color });
  }

  return items;
}

export default function AdView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: item, isLoading, isError, error } = useItem(id!);

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: 48 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (isError || !item) {
    return (
      <Alert
        type="error"
        message="Ошибка загрузки"
        description={error?.message || 'Объявление не найдено'}
      />
    );
  }

  const emptyFields = getEmptyFields(item as unknown as { description?: string; params: Record<string, unknown> });
  const paramItems = renderParams(item.category, item.params as unknown as Record<string, unknown>);

  return (
    <div>
      <Breadcrumb
        style={{ marginBottom: 16 }}
        items={[
          { title: <Link to="/ads">Мои объявления</Link> },
          { title: item.title },
        ]}
      />

      <Card>
        <Row gutter={[24, 24]}>
          <Col xs={24} md={10}>
            <Image
              src={item.imageUrl}
              alt={item.title}
              fallback="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2YwZjBmMCIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBkb21pbmFudC1iYXNlbGluZT0ibWlkZGxlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXNpemU9IjE2IiBmaWxsPSIjOTk5Ij7QndC10YIg0YTQvtGC0L48L3RleHQ+PC9zdmc+"
              style={{ width: '100%', borderRadius: 8 }}
            />
          </Col>
          <Col xs={24} md={14}>
            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
              <div>
                <Tag color="blue">{CATEGORY_LABELS[item.category]}</Tag>
                <Typography.Title level={3} style={{ marginTop: 8 }}>
                  {item.title}
                </Typography.Title>
                <Typography.Title level={2} style={{ margin: 0, color: '#00aaff' }}>
                  {item.price.toLocaleString('ru-RU')} ₽
                </Typography.Title>
                <Typography.Text type="secondary">
                  Опубликовано: {dayjs(item.createdAt).format('DD.MM.YYYY')}
                </Typography.Text>
              </div>

              {emptyFields.length > 0 && (
                <Alert
                  type="warning"
                  icon={<WarningOutlined />}
                  showIcon
                  message="Требуются доработки"
                  description={`Незаполненные поля: ${emptyFields.join(', ')}`}
                />
              )}

              {paramItems.length > 0 && (
                <Descriptions column={1} bordered size="small" title="Характеристики">
                  {paramItems.map((p) => (
                    <Descriptions.Item key={p.label} label={p.label}>
                      {p.value}
                    </Descriptions.Item>
                  ))}
                </Descriptions>
              )}

              {item.description && (
                <div>
                  <Typography.Title level={5}>Описание</Typography.Title>
                  <Typography.Paragraph>{item.description}</Typography.Paragraph>
                </div>
              )}

              <Space>
                <Button
                  type="primary"
                  icon={<EditOutlined />}
                  onClick={() => navigate(`/ads/${id}/edit`)}
                >
                  Редактировать
                </Button>
                <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/ads')}>
                  К списку
                </Button>
              </Space>
            </Space>
          </Col>
        </Row>
      </Card>
    </div>
  );
}

