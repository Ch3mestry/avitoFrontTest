import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Typography,
  Input,
  Select,
  Row,
  Col,
  Checkbox,
  Button,
  Pagination,
  Skeleton,
  Empty,
  Alert,
  Card,
} from 'antd';
import { SearchOutlined, ClearOutlined, PlusOutlined } from '@ant-design/icons';
import AdCard from '../../components/AdCard';
import { useItemsList } from '../../hooks/useItems';
import { useFiltersStore } from '../../store/useFiltersStore';
import { useFiltersUrlSync } from '../../hooks/useFiltersUrlSync';
import { useDebounce } from '../../hooks/useDebounce';
import type { Category } from '../../types';
import { CATEGORY_LABELS } from '../../types';

const PAGE_SIZE = 10;
const CATEGORIES: Category[] = ['electronics', 'auto', 'real_estate'];

export default function AdsList() {
  useFiltersUrlSync();
  const navigate = useNavigate();

  const {
    search,
    categories,
    needsRevision,
    sortColumn,
    sortDirection,
    page,
    setSearch,
    toggleCategory,
    setNeedsRevision,
    setSort,
    setPage,
    resetFilters,
  } = useFiltersStore();

  const [searchInput, setSearchInput] = useState(search);
  const debouncedSearch = useDebounce(searchInput, 300);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    if (debouncedSearch !== search) {
      setSearch(debouncedSearch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const { data, isLoading, isError, error } = useItemsList({
    q: search || undefined,
    categories: categories.length ? categories : undefined,
    needsRevision: needsRevision || undefined,
    sortColumn,
    sortDirection,
    limit: PAGE_SIZE,
    skip: (page - 1) * PAGE_SIZE,
  });

  const handleSortChange = (value: string) => {
    const [col, dir] = value.split('_') as ['title' | 'createdAt', 'asc' | 'desc'];
    setSort(col, dir);
  };

  return (
    <div>
      <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Мои объявления{data ? ` (${data.total})` : ''}
        </Typography.Title>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate('/ads/new')}
        >
          Создать объявление
        </Button>
      </Row>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col flex="auto">
          <Input
            placeholder="Поиск по названию"
            prefix={<SearchOutlined />}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            allowClear
          />
        </Col>
        <Col>
          <Select
            value={`${sortColumn}_${sortDirection}`}
            onChange={handleSortChange}
            style={{ width: 200 }}
            options={[
              { value: 'createdAt_desc', label: 'Сначала новые' },
              { value: 'createdAt_asc', label: 'Сначала старые' },
              { value: 'title_asc', label: 'Название: А-Я' },
              { value: 'title_desc', label: 'Название: Я-А' },
            ]}
          />
        </Col>
      </Row>

      <Row gutter={24}>
        <Col xs={24} md={6}>
          <Card size="small" title="Фильтры" style={{ marginBottom: 16 }}>
            <div style={{ marginBottom: 16 }}>
              <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>
                Категория
              </Typography.Text>
              {CATEGORIES.map((cat) => (
                <div key={cat} style={{ marginBottom: 4 }}>
                  <Checkbox
                    checked={categories.includes(cat)}
                    onChange={() => toggleCategory(cat)}
                  >
                    {CATEGORY_LABELS[cat]}
                  </Checkbox>
                </div>
              ))}
            </div>

            <div style={{ marginBottom: 16 }}>
              <Checkbox
                checked={needsRevision}
                onChange={(e) => setNeedsRevision(e.target.checked)}
              >
                Только требующие доработок
              </Checkbox>
            </div>

            <Button icon={<ClearOutlined />} onClick={resetFilters} block>
              Сбросить фильтры
            </Button>
          </Card>
        </Col>

        <Col xs={24} md={18}>
          {isLoading && (
            <Row gutter={[16, 16]}>
              {Array.from({ length: 6 }).map((_, i) => (
                <Col key={i} xs={24} sm={12} lg={8}>
                  <Card>
                    <Skeleton active paragraph={{ rows: 2 }} />
                  </Card>
                </Col>
              ))}
            </Row>
          )}

          {isError && (
            <Alert
              type="error"
              title="Ошибка загрузки"
              description={error?.message || 'Не удалось загрузить объявления'}
              style={{ marginBottom: 16 }}
            />
          )}

          {data && data.items.length === 0 && (
            <Empty description="Объявления не найдены" style={{ padding: 48 }} />
          )}

          {data && data.items.length > 0 && (
            <>
              <Row gutter={[16, 16]}>
                {data.items.map((item) => (
                  <Col key={item.id} xs={24} sm={12} lg={8}>
                    <AdCard item={item} />
                  </Col>
                ))}
              </Row>

              <div style={{ textAlign: 'center', marginTop: 24 }}>
                <Pagination
                  current={page}
                  pageSize={PAGE_SIZE}
                  total={data.total}
                  onChange={setPage}
                  showSizeChanger={false}
                />
              </div>
            </>
          )}
        </Col>
      </Row>
    </div>
  );
}
