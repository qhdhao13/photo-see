import React, { useState, useEffect } from 'react';
import { Image, Spin, Checkbox, Card, List, Space, Typography, Dropdown, Button } from 'antd';
import { MoreOutlined } from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { ImageInfo } from '../../shared/types';
import './ImageGallery.css';

const { Text } = Typography;

interface ImageGalleryProps {
  images: ImageInfo[];
  viewMode: 'grid' | 'list';
  loading: boolean;
  selectedImages: string[];
  onSelectImages: (paths: string[]) => void;
  onViewImage: (image: ImageInfo) => void;
  onDeleteImages: (paths: string[]) => void;
  onEditImage?: (image: ImageInfo) => void;
  onViewInfo?: (image: ImageInfo) => void;
}

const ImageGallery: React.FC<ImageGalleryProps> = ({
  images,
  viewMode,
  loading,
  selectedImages,
  onSelectImages,
  onViewImage,
  onDeleteImages,
  onEditImage,
  onViewInfo,
}) => {
  const [imageDataCache, setImageDataCache] = useState<Record<string, string>>({});

  // 加载图片数据
  useEffect(() => {
    const loadImages = async () => {
      const cache: Record<string, string> = {};
      for (const image of images.slice(0, 50)) { // 只加载前50张，避免内存问题
        try {
          const result = await window.electronAPI.readImageFile(image.path);
          if (result.success && result.data) {
            cache[image.path] = `data:image/${image.format || 'jpeg'};base64,${result.data}`;
          }
        } catch (error) {
          console.error(`加载图片失败: ${image.path}`, error);
        }
      }
      setImageDataCache(cache);
    };

    if (images.length > 0) {
      loadImages();
    }
  }, [images]);

  // 切换选择状态
  const handleToggleSelect = (imagePath: string) => {
    if (selectedImages.includes(imagePath)) {
      onSelectImages(selectedImages.filter(path => path !== imagePath));
    } else {
      onSelectImages([...selectedImages, imagePath]);
    }
  };

  // 格式化文件大小
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  // 右键菜单
  const getContextMenu = (image: ImageInfo): MenuProps['items'] => {
    const items: MenuProps['items'] = [];
    
    if (onEditImage) {
      items.push({
        key: 'edit',
        label: '裁剪',
        onClick: () => onEditImage(image),
      });
    }
    
    if (onViewInfo) {
      items.push({
        key: 'info',
        label: '查看信息',
        onClick: () => onViewInfo(image),
      });
    }
    
    items.push({
      key: 'delete',
      label: '删除',
      danger: true,
      onClick: () => onDeleteImages([image.path]),
    });
    
    return items;
  };

  if (loading) {
    return (
      <div className="image-gallery-loading">
        <Spin size="large" tip="正在扫描图片..." />
      </div>
    );
  }

  if (images.length === 0) {
    return (
      <div className="image-gallery-empty">
        <p>暂无图片，请选择文件夹开始扫描</p>
      </div>
    );
  }

  // 网格视图
  if (viewMode === 'grid') {
    return (
      <div className="image-gallery-grid">
        {images.map((image) => {
          const imageUrl = imageDataCache[image.path] || `file://${image.path}`;
          const isSelected = selectedImages.includes(image.path);

          return (
            <Card
              key={image.path}
              className={`image-card ${isSelected ? 'selected' : ''}`}
              hoverable
              cover={
                <div className="image-card-cover">
                  <Image
                    src={imageUrl}
                    alt={image.name}
                    preview={false}
                    onClick={() => onViewImage(image)}
                    style={{ width: '100%', height: '200px', objectFit: 'cover' }}
                  />
                  <Checkbox
                    className="image-checkbox"
                    checked={isSelected}
                    onChange={() => handleToggleSelect(image.path)}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <Dropdown
                    menu={{ items: getContextMenu(image) }}
                    trigger={['contextMenu']}
                  >
                    <Button
                      type="text"
                      icon={<MoreOutlined />}
                      className="image-menu-button"
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                    />
                  </Dropdown>
                </div>
              }
            >
              <Card.Meta
                title={
                  <Text ellipsis style={{ width: '100%' }}>
                    {image.name}
                  </Text>
                }
                description={
                  <Space direction="vertical" size={0}>
                    <Text type="secondary" style={{ fontSize: '12px' }}>
                      {formatFileSize(image.size)}
                    </Text>
                    {image.width && image.height && (
                      <Text type="secondary" style={{ fontSize: '12px' }}>
                        {image.width} × {image.height}
                      </Text>
                    )}
                  </Space>
                }
              />
            </Card>
          );
        })}
      </div>
    );
  }

  // 列表视图
  return (
    <List
      className="image-gallery-list"
      dataSource={images}
      renderItem={(image) => {
        const imageUrl = imageDataCache[image.path] || `file://${image.path}`;
        const isSelected = selectedImages.includes(image.path);

        return (
          <List.Item
            className={`image-list-item ${isSelected ? 'selected' : ''}`}
            onClick={() => handleToggleSelect(image.path)}
            onDoubleClick={() => onViewImage(image)}
          >
            <Checkbox checked={isSelected} />
            <Image
              src={imageUrl}
              alt={image.name}
              preview={false}
              width={80}
              height={80}
              style={{ objectFit: 'cover', marginLeft: 16 }}
            />
            <div className="image-list-info">
              <Text strong>{image.name}</Text>
              <Space>
                <Text type="secondary">{formatFileSize(image.size)}</Text>
                {image.width && image.height && (
                  <Text type="secondary">
                    {image.width} × {image.height}
                  </Text>
                )}
                {image.format && (
                  <Text type="secondary" style={{ textTransform: 'uppercase' }}>
                    {image.format}
                  </Text>
                )}
              </Space>
            </div>
          </List.Item>
        );
      }}
    />
  );
};

export default ImageGallery;

