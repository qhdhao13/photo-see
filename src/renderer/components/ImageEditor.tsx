import React, { useState, useCallback } from 'react';
import { Modal, Button, Space, Select, message } from 'antd';
import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import ReactCrop, { Crop, PixelCrop, makeAspectCrop, centerCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { ImageInfo } from '../../shared/types';
import './ImageEditor.css';

interface ImageEditorProps {
  image: ImageInfo | null;
  onClose: () => void;
  onSave: (croppedImage: Blob) => void;
}

const ImageEditor: React.FC<ImageEditorProps> = ({ image, onClose, onSave }) => {
  const [imgSrc, setImgSrc] = useState<string>('');
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [aspectRatio, setAspectRatio] = useState<number | undefined>(undefined);
  const [imgRef, setImgRef] = useState<HTMLImageElement | null>(null);

  // 加载图片
  React.useEffect(() => {
    if (image) {
      const loadImage = async () => {
        try {
          const result = await window.electronAPI.readImageFile(image.path);
          if (result.success && result.data) {
            setImgSrc(`data:image/${image.format || 'jpeg'};base64,${result.data}`);
          } else {
            setImgSrc(`file://${image.path}`);
          }
        } catch (error) {
          console.error('加载图片失败:', error);
          setImgSrc(`file://${image.path}`);
        }
      };
      loadImage();
    }
  }, [image]);

  // 图片加载完成后的回调
  const onImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const { width, height } = e.currentTarget;
    const crop = centerCrop(
      makeAspectCrop(
        {
          unit: '%',
          width: 90,
        },
        16 / 9,
        width,
        height
      ),
      width,
      height
    );
    setCrop(crop);
  }, []);

  // 应用裁剪
  const handleApplyCrop = async () => {
    if (!imgRef || !completedCrop) {
      message.warning('请先选择裁剪区域');
      return;
    }

    try {
      const canvas = document.createElement('canvas');
      const scaleX = imgRef.naturalWidth / imgRef.width;
      const scaleY = imgRef.naturalHeight / imgRef.height;
      const pixelRatio = window.devicePixelRatio;

      canvas.width = completedCrop.width * scaleX * pixelRatio;
      canvas.height = completedCrop.height * scaleY * pixelRatio;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('无法创建Canvas上下文');
      }

      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      ctx.imageSmoothingQuality = 'high';

      const cropX = completedCrop.x * scaleX;
      const cropY = completedCrop.y * scaleY;

      ctx.drawImage(
        imgRef,
        cropX,
        cropY,
        completedCrop.width * scaleX,
        completedCrop.height * scaleY,
        0,
        0,
        completedCrop.width * scaleX,
        completedCrop.height * scaleY
      );

      canvas.toBlob((blob) => {
        if (blob) {
          onSave(blob);
          onClose();
        } else {
          message.error('裁剪失败');
        }
      }, `image/${image?.format || 'jpeg'}`);
    } catch (error) {
      console.error('裁剪图片失败:', error);
      message.error('裁剪过程中发生错误');
    }
  };

  // 设置裁剪比例
  const handleAspectRatioChange = (value: string) => {
    if (value === 'free') {
      setAspectRatio(undefined);
    } else {
      const [w, h] = value.split(':').map(Number);
      setAspectRatio(w / h);
    }
  };

  if (!image) return null;

  return (
    <Modal
      open={true}
      onCancel={onClose}
      footer={null}
      width="90%"
      style={{ top: 20 }}
      className="image-editor-modal"
    >
      <div className="image-editor">
        <div className="image-editor-toolbar">
          <Space>
            <span>裁剪比例：</span>
            <Select
              defaultValue="free"
              style={{ width: 120 }}
              onChange={handleAspectRatioChange}
            >
              <Select.Option value="free">自由</Select.Option>
              <Select.Option value="1:1">1:1</Select.Option>
              <Select.Option value="4:3">4:3</Select.Option>
              <Select.Option value="16:9">16:9</Select.Option>
              <Select.Option value="3:2">3:2</Select.Option>
            </Select>
          </Space>
          <Space>
            <Button icon={<CloseOutlined />} onClick={onClose}>
              取消
            </Button>
            <Button
              type="primary"
              icon={<CheckOutlined />}
              onClick={handleApplyCrop}
            >
              应用裁剪
            </Button>
          </Space>
        </div>
        <div className="image-editor-content">
          {imgSrc && (
            <ReactCrop
              crop={crop}
              onChange={(_, percentCrop) => setCrop(percentCrop)}
              onComplete={(c) => setCompletedCrop(c)}
              aspect={aspectRatio}
            >
              <img
                ref={setImgRef}
                alt="Crop me"
                src={imgSrc}
                style={{ maxWidth: '100%' }}
                onLoad={onImageLoad}
              />
            </ReactCrop>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default ImageEditor;



