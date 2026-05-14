import { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Typography,
  Button,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Breadcrumb,
  Card,
  Row,
  Col,
  message,
  Divider,
  Tag,
} from 'antd';
import {
  SaveOutlined,
  CloseOutlined,
  BulbOutlined,
  DollarOutlined,
  CheckOutlined,
  LoadingOutlined,
  RobotOutlined,
} from '@ant-design/icons';
import { useCreateItem } from '../../hooks/useItems';
import { generateDescription, suggestPrice } from '../../api/llm';
import { CATEGORY_LABELS } from '../../types';
import type { Category, ItemCreatePayload } from '../../types';
import PhotoUploader from '../../components/PhotoUploader';
import { reassignPhotos } from '../../storage/photoStorage';

const CATEGORY_PARAM_FIELDS: Record<Category, string[]> = {
  auto: ['brand', 'model', 'yearOfManufacture', 'transmission', 'mileage', 'enginePower'],
  real_estate: ['type', 'address', 'area', 'floor'],
  electronics: ['type', 'brand', 'model', 'condition', 'color'],
};

const TEMP_ID_KEY = 'avito_new_temp_id';

function getOrCreateTempId(): string {
  let id = localStorage.getItem(TEMP_ID_KEY);
  if (!id) {
    id = `new_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(TEMP_ID_KEY, id);
  }
  return id;
}

function clearTempId() {
  localStorage.removeItem(TEMP_ID_KEY);
}

export default function AdNew() {
  const navigate = useNavigate();
  const createMutation = useCreateItem();
  const [form] = Form.useForm();
  const [messageApi, contextHolder] = message.useMessage();
  const tempIdRef = useRef<string>(getOrCreateTempId());

  const [aiDescription, setAiDescription] = useState<string | null>(null);
  const [aiPrice, setAiPrice] = useState<string | null>(null);
  const [loadingDescription, setLoadingDescription] = useState(false);
  const [loadingPrice, setLoadingPrice] = useState(false);
  const [isAiDescription, setIsAiDescription] = useState(false);
  const lastAppliedAiTextRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const category = Form.useWatch('category', form) as Category | undefined;
  const descriptionValue = Form.useWatch('description', form) as string | undefined;

  const prevCategoryRef = useRef<Category | undefined>(category);

  useEffect(() => {
    if (!category || category === prevCategoryRef.current) {
      prevCategoryRef.current = category;
      return;
    }

    const oldFields = prevCategoryRef.current
      ? CATEGORY_PARAM_FIELDS[prevCategoryRef.current]
      : [];
    const newFields = CATEGORY_PARAM_FIELDS[category];
    const toClear = oldFields.filter((f) => !newFields.includes(f));

    if (toClear.length > 0) {
      const reset: Record<string, undefined> = {};
      toClear.forEach((f) => {
        reset[f] = undefined;
      });
      form.setFieldsValue(reset);
    }

    prevCategoryRef.current = category;
  }, [category, form]);

  useEffect(() => {
    if (!isAiDescription) return;
    if (descriptionValue !== lastAppliedAiTextRef.current) {
      setIsAiDescription(false);
    }
  }, [descriptionValue, isAiDescription]);

  const handleSubmit = async (values: Record<string, unknown>) => {
    const cat = values.category as Category;
    const allowedFields = CATEGORY_PARAM_FIELDS[cat] || [];
    const params: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if (values[field] !== undefined && values[field] !== null && values[field] !== '') {
        params[field] = values[field];
      }
    }

    const payload: ItemCreatePayload = {
      category: cat,
      title: values.title as string,
      description: (values.description as string) || undefined,
      price: values.price as number,
      params,
    };

    try {
      const created = await createMutation.mutateAsync(payload);
      try {
        await reassignPhotos(tempIdRef.current, String(created.id));
      } catch {
        // photos optional
      }
      clearTempId();
      messageApi.success('Объявление создано');
      navigate(`/ads/${created.id}`);
    } catch {
      messageApi.error('Не удалось создать объявление');
    }
  };

  const getFormParamsForLLM = () => {
    const values = form.getFieldsValue(true);
    const cat = values.category as Category;
    const fields = CATEGORY_PARAM_FIELDS[cat] || [];
    const params: Record<string, unknown> = {};
    for (const field of fields) {
      if (values[field] !== undefined && values[field] !== '') {
        params[field] = values[field];
      }
    }
    return { title: values.title, category: cat, description: values.description, params };
  };

  const handleGenerateDescription = async () => {
    const { title, category: cat } = getFormParamsForLLM();
    if (!title || !cat) {
      messageApi.warning('Сначала заполните название и категорию');
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoadingDescription(true);
    setAiDescription('');
    try {
      const { description, params } = getFormParamsForLLM();
      const result = await generateDescription(
        title,
        CATEGORY_LABELS[cat] || cat,
        params,
        description || undefined,
        {
          signal: controller.signal,
          onChunk: (text) => setAiDescription(text),
        },
      );
      setAiDescription(result);
    } catch {
      if (!controller.signal.aborted) {
        messageApi.error('Не удалось сгенерировать описание');
        setAiDescription(null);
      }
    } finally {
      setLoadingDescription(false);
    }
  };

  const handleSuggestPrice = async () => {
    const { title, category: cat, params } = getFormParamsForLLM();
    if (!title || !cat) {
      messageApi.warning('Сначала заполните название и категорию');
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoadingPrice(true);
    setAiPrice('');
    try {
      const result = await suggestPrice(title, CATEGORY_LABELS[cat] || cat, params, {
        signal: controller.signal,
        onChunk: (text) => setAiPrice(text),
      });
      setAiPrice(result);
    } catch {
      if (!controller.signal.aborted) {
        messageApi.error('Не удалось получить рекомендацию по цене');
        setAiPrice(null);
      }
    } finally {
      setLoadingPrice(false);
    }
  };

  const applyDescription = () => {
    if (aiDescription) {
      form.setFieldValue('description', aiDescription);
      lastAppliedAiTextRef.current = aiDescription;
      setIsAiDescription(true);
      setAiDescription(null);
    }
  };

  const applyPrice = () => {
    if (aiPrice) {
      const num = parseInt(aiPrice.replace(/\D/g, ''), 10);
      if (!isNaN(num)) {
        form.setFieldValue('price', num);
      }
      setAiPrice(null);
    }
  };

  return (
    <div>
      {contextHolder}
      <Breadcrumb
        style={{ marginBottom: 16 }}
        items={[
          { title: <Link to="/ads">Мои объявления</Link> },
          { title: 'Новое объявление' },
        ]}
      />

      <Row gutter={24}>
        <Col xs={24} lg={16}>
          <Card title="Создание объявления">
            <Form form={form} layout="vertical" onFinish={handleSubmit}>
              <Form.Item
                name="category"
                label="Категория"
                rules={[{ required: true, message: 'Выберите категорию' }]}
              >
                <Select
                  placeholder="Выберите категорию"
                  options={[
                    { value: 'electronics', label: 'Электроника' },
                    { value: 'auto', label: 'Транспорт' },
                    { value: 'real_estate', label: 'Недвижимость' },
                  ]}
                />
              </Form.Item>

              <Form.Item
                name="title"
                label="Название"
                rules={[{ required: true, message: 'Введите название' }]}
              >
                <Input maxLength={200} />
              </Form.Item>

              <Form.Item
                name="price"
                label="Цена (₽)"
                rules={[{ required: true, message: 'Укажите цену' }]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  formatter={(value) =>
                    `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
                  }
                  parser={(value) => Number(value?.replace(/\s/g, '') || 0) as unknown as 0}
                />
              </Form.Item>

              {category && (
                <>
                  <Divider>Характеристики</Divider>
                  {renderCategoryFields(category)}
                </>
              )}

              <Form.Item
                name="description"
                label={
                  <Space size={8}>
                    <span>Описание</span>
                    {isAiDescription && (
                      <Tag color="purple" icon={<RobotOutlined />}>
                        Сгенерировано AI
                      </Tag>
                    )}
                  </Space>
                }
              >
                <Input.TextArea rows={4} maxLength={3000} showCount />
              </Form.Item>

              <Divider>Фотографии</Divider>
              <PhotoUploader itemId={tempIdRef.current} />

              <Space style={{ marginTop: 24 }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SaveOutlined />}
                  loading={createMutation.isPending}
                >
                  Создать
                </Button>
                <Button
                  icon={<CloseOutlined />}
                  onClick={() => navigate('/ads')}
                >
                  Отменить
                </Button>
              </Space>
            </Form>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card title="AI-ассистент" style={{ marginBottom: 16 }}>
            <Space orientation="vertical" style={{ width: '100%' }}>
              <Button
                icon={loadingDescription ? <LoadingOutlined /> : <BulbOutlined />}
                onClick={handleGenerateDescription}
                loading={loadingDescription}
                block
              >
                {descriptionValue ? 'Улучшить описание' : 'Придумать описание'}
              </Button>

              {aiDescription !== null && (
                <Card size="small" style={{ background: '#f6ffed' }}>
                  <Typography.Paragraph style={{ marginBottom: 8, whiteSpace: 'pre-wrap' }}>
                    {aiDescription || (loadingDescription ? '…' : '')}
                  </Typography.Paragraph>
                  {!loadingDescription && aiDescription && (
                    <Button
                      type="primary"
                      size="small"
                      icon={<CheckOutlined />}
                      onClick={applyDescription}
                    >
                      Применить
                    </Button>
                  )}
                </Card>
              )}

              <Divider />

              <Button
                icon={loadingPrice ? <LoadingOutlined /> : <DollarOutlined />}
                onClick={handleSuggestPrice}
                loading={loadingPrice}
                block
              >
                Узнать рыночную цену
              </Button>

              {aiPrice !== null && (
                <Card size="small" style={{ background: '#e6f7ff' }}>
                  <Typography.Paragraph style={{ marginBottom: 8 }}>
                    Рекомендуемая цена:{' '}
                    <strong>{aiPrice || (loadingPrice ? '…' : '')} ₽</strong>
                  </Typography.Paragraph>
                  {!loadingPrice && aiPrice && (
                    <Button
                      type="primary"
                      size="small"
                      icon={<CheckOutlined />}
                      onClick={applyPrice}
                    >
                      Применить
                    </Button>
                  )}
                </Card>
              )}
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
}

function renderCategoryFields(category: Category) {
  if (category === 'auto') {
    return (
      <>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="brand" label="Марка">
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="model" label="Модель">
              <Input />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="yearOfManufacture" label="Год выпуска">
              <InputNumber style={{ width: '100%' }} min={1900} max={2030} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="transmission" label="КПП">
              <Select
                allowClear
                options={[
                  { value: 'automatic', label: 'Автоматическая' },
                  { value: 'manual', label: 'Механическая' },
                ]}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="mileage" label="Пробег (км)">
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="enginePower" label="Мощность (л.с.)">
          <InputNumber style={{ width: '100%' }} min={0} />
        </Form.Item>
      </>
    );
  }

  if (category === 'real_estate') {
    return (
      <>
        <Form.Item name="type" label="Тип">
          <Select
            allowClear
            options={[
              { value: 'flat', label: 'Квартира' },
              { value: 'house', label: 'Дом' },
              { value: 'room', label: 'Комната' },
            ]}
          />
        </Form.Item>
        <Form.Item name="address" label="Адрес">
          <Input />
        </Form.Item>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="area" label="Площадь (м²)">
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="floor" label="Этаж">
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
        </Row>
      </>
    );
  }

  if (category === 'electronics') {
    return (
      <>
        <Form.Item name="type" label="Тип">
          <Select
            allowClear
            options={[
              { value: 'phone', label: 'Телефон' },
              { value: 'laptop', label: 'Ноутбук' },
              { value: 'misc', label: 'Другое' },
            ]}
          />
        </Form.Item>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="brand" label="Бренд">
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="model" label="Модель">
              <Input />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="condition" label="Состояние">
              <Select
                allowClear
                options={[
                  { value: 'new', label: 'Новый' },
                  { value: 'used', label: 'Б/у' },
                ]}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="color" label="Цвет">
              <Input />
            </Form.Item>
          </Col>
        </Row>
      </>
    );
  }

  return null;
}
