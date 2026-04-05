import { Card, Tag, Typography } from 'antd';
import { WarningOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import type { ItemListItem } from '../types';
import { CATEGORY_LABELS } from '../types';

interface AdCardProps {
  item: ItemListItem;
}

const CATEGORY_COLORS: Record<string, string> = {
  auto: 'blue',
  real_estate: 'green',
  electronics: 'purple',
};

export default function AdCard({ item }: AdCardProps) {
  const navigate = useNavigate();

  return (
    <Card
      hoverable
      onClick={() => navigate(`/ads/${item.id}`)}
      styles={{ body: { padding: 16 } }}
    >
      <Tag color={CATEGORY_COLORS[item.category]}>{CATEGORY_LABELS[item.category]}</Tag>
      {item.needsRevision && (
        <Tag icon={<WarningOutlined />} color="warning">
          Требует доработок
        </Tag>
      )}
      <Typography.Title level={5} style={{ margin: '8px 0 4px' }} ellipsis={{ rows: 2 }}>
        {item.title}
      </Typography.Title>
      <Typography.Text strong style={{ fontSize: 16 }}>
        {item.price !== null ? `${item.price.toLocaleString('ru-RU')} ₽` : 'Цена не указана'}
      </Typography.Text>
    </Card>
  );
}
