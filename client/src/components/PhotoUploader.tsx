import { useEffect, useState } from 'react';
import { Upload, message, Image, Button, Space, Typography } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import {
  addPhoto,
  deletePhoto,
  listPhotos,
  type StoredPhoto,
} from '../storage/photoStorage';

interface PhotoUploaderProps {
  itemId: string;
  readOnly?: boolean;
  maxCount?: number;
}

interface PhotoView {
  photo: StoredPhoto;
  url: string;
}

export default function PhotoUploader({
  itemId,
  readOnly = false,
  maxCount = 8,
}: PhotoUploaderProps) {
  const [photos, setPhotos] = useState<PhotoView[]>([]);

  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];

    listPhotos(itemId)
      .then((list) => {
        if (cancelled) return;
        const views: PhotoView[] = list.map((p) => {
          const url = URL.createObjectURL(p.blob);
          urls.push(url);
          return { photo: p, url };
        });
        setPhotos(views);
      })
      .catch(() => {
        if (!cancelled) setPhotos([]);
      });

    return () => {
      cancelled = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [itemId]);

  const handleAdd = async (file: File) => {
    if (photos.length >= maxCount) {
      message.warning(`Можно загрузить не больше ${maxCount} фото`);
      return false;
    }
    if (!file.type.startsWith('image/')) {
      message.error('Можно загружать только изображения');
      return false;
    }
    try {
      const stored = await addPhoto(itemId, file);
      const url = URL.createObjectURL(stored.blob);
      setPhotos((prev) => [...prev, { photo: stored, url }]);
    } catch {
      message.error('Не удалось сохранить фото');
    }
    return false;
  };

  const handleRemove = async (view: PhotoView) => {
    try {
      await deletePhoto(view.photo.id);
      URL.revokeObjectURL(view.url);
      setPhotos((prev) => prev.filter((p) => p.photo.id !== view.photo.id));
    } catch {
      message.error('Не удалось удалить фото');
    }
  };

  if (readOnly && photos.length === 0) return null;

  return (
    <div>
      <Space wrap size={[12, 12]}>
        {photos.map((view) => (
          <div key={view.photo.id} style={{ position: 'relative' }}>
            <Image
              src={view.url}
              alt={view.photo.name}
              width={120}
              height={120}
              style={{ objectFit: 'cover', borderRadius: 6 }}
            />
            {!readOnly && (
              <Button
                size="small"
                danger
                icon={<DeleteOutlined />}
                onClick={() => handleRemove(view)}
                style={{ position: 'absolute', top: 4, right: 4 }}
              />
            )}
          </div>
        ))}

        {!readOnly && photos.length < maxCount && (
          <Upload
            accept="image/*"
            showUploadList={false}
            beforeUpload={handleAdd}
            multiple
          >
            <div
              style={{
                width: 120,
                height: 120,
                border: '1px dashed #d9d9d9',
                borderRadius: 6,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                background: '#fafafa',
              }}
            >
              <PlusOutlined />
              <Typography.Text style={{ marginTop: 4 }}>Загрузить</Typography.Text>
            </div>
          </Upload>
        )}
      </Space>
    </div>
  );
}
