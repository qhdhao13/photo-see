import React, { useState, useEffect } from 'react';
import { Modal, Button, Space, Slider } from 'antd';
import {
  CloseOutlined,
  LeftOutlined,
  RightOutlined,
  ZoomInOutlined,
  ZoomOutOutlined,
  RotateRightOutlined,
  DeleteOutlined,
  EditOutlined,
} from '@ant-design/icons';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import { ImageInfo } from '../../shared/types';
import './ImageViewer.css';

interface ImageViewerProps {
  image: ImageInfo;
  images: ImageInfo[];
  onClose: () => void;
  onNavigate: (direction: 'prev' | 'next') => void;
  onEditImage?: (image: ImageInfo) => void;
}

const ImageViewer: React.FC<ImageViewerProps> = ({
  image,
  images,
  onClose,
  onNavigate,
  onEditImage,
}) => {
  const [imageUrl, setImageUrl] = useState<string>('');
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  // 加载图片
  useEffect(() => {
    const loadImage = async () => {
      try {
        const result = await window.electronAPI.readImageFile(image.path);
        if (result.success && result.data) {
          setImageUrl(`data:image/${image.format || 'jpeg'};base64,${result.data}`);
        } else {
          setImageUrl(`file://${image.path}`);
        }
      } catch (error) {
        console.error('加载图片失败:', error);
        setImageUrl(`file://${image.path}`);
      }
    };

    loadImage();
    setZoom(1);
    setRotation(0);
  }, [image]);

  // 键盘快捷键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        onNavigate('prev');
      } else if (e.key === 'ArrowRight') {
        onNavigate('next');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onNavigate]);

  // 缩放控制
  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 0.25, 5));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 0.25, 0.5));
  };

  const handleZoomChange = (value: number) => {
    setZoom(value);
  };

  // 旋转
  const handleRotate = () => {
    setRotation(prev => (prev + 90) % 360);
  };

  // 删除图片
  const handleDelete = async () => {
    try {
      const result = await window.electronAPI.deleteImage(image.path);
      if (result.success) {
        onClose();
        // 导航到下一张或上一张
        const currentIndex = images.findIndex(img => img.path === image.path);
        if (currentIndex < images.length - 1) {
          onNavigate('next');
        } else if (currentIndex > 0) {
          onNavigate('prev');
        } else {
          onClose();
        }
      }
    } catch (error) {
      console.error('删除图片失败:', error);
    }
  };

  const currentIndex = images.findIndex(img => img.path === image.path) + 1;

  return (
    <Modal
      open={true}
      onCancel={onClose}
      footer={null}
      width="100%"
      style={{ top: 0, paddingBottom: 0 }}
      className="image-viewer-modal"
      closable={false}
    >
      <div className="image-viewer">
        <div className="image-viewer-toolbar">
          <Space>
            <Button
              icon={<LeftOutlined />}
              onClick={() => onNavigate('prev')}
              disabled={currentIndex === 1}
            >
              上一张
            </Button>
            <Button
              icon={<RightOutlined />}
              onClick={() => onNavigate('next')}
              disabled={currentIndex === images.length}
            >
              下一张
            </Button>
            <span className="image-viewer-counter">
              {currentIndex} / {images.length}
            </span>
          </Space>
          <Space>
            <Button icon={<ZoomOutOutlined />} onClick={handleZoomOut} />
            <Slider
              min={0.5}
              max={5}
              step={0.1}
              value={zoom}
              onChange={handleZoomChange}
              style={{ width: 150 }}
            />
            <Button icon={<ZoomInOutlined />} onClick={handleZoomIn} />
            <Button icon={<RotateRightOutlined />} onClick={handleRotate} />
            {onEditImage && (
              <Button
                icon={<EditOutlined />}
                onClick={() => {
                  onEditImage(image);
                  onClose();
                }}
              >
                裁剪
              </Button>
            )}
            <Button
              danger
              icon={<DeleteOutlined />}
              onClick={handleDelete}
            >
              删除
            </Button>
            <Button icon={<CloseOutlined />} onClick={onClose}>
              关闭
            </Button>
          </Space>
        </div>
        <div className="image-viewer-content">
          <TransformWrapper
            initialScale={zoom}
            minScale={0.5}
            maxScale={5}
            wheel={{ step: 0.1 }}
            doubleClick={{ disabled: true }}
          >
            <TransformComponent>
              <img
                src={imageUrl}
                alt={image.name}
                style={{
                  transform: `rotate(${rotation}deg)`,
                  maxWidth: '100%',
                  maxHeight: '100%',
                }}
              />
            </TransformComponent>
          </TransformWrapper>
        </div>
      </div>
    </Modal>
  );
};

export default ImageViewer;

