import { Card, Tag, Typography, Image } from 'antd';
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
      cover={
        <Image
          alt={item.title}
          src={item.imageUrl}
          fallback="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMzAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2YwZjBmMCIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBkb21pbmFudC1iYXNlbGluZT0ibWlkZGxlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXNpemU9IjE0IiBmaWxsPSIjOTk5Ij7QndC10YIg0YTQvtGC0L48L3RleHQ+PC9zdmc+"
          preview={false}
          style={{ height: 180, objectFit: 'cover' }}
        />
      }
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
        {item.price.toLocaleString('ru-RU')} ₽
      </Typography.Text>
    </Card>
  );
}
