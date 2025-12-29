import React, { useState, useEffect } from 'react';
import { Modal, Descriptions, Spin } from 'antd';
import { ImageInfo } from '../../shared/types';
import * as exifr from 'exifr';

interface ImageInfoModalProps {
  image: ImageInfo | null;
  visible: boolean;
  onClose: () => void;
}

const ImageInfoModal: React.FC<ImageInfoModalProps> = ({
  image,
  visible,
  onClose,
}) => {
  const [exifData, setExifData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && image) {
      loadExifData();
    } else {
      setExifData(null);
    }
  }, [visible, image]);

  const loadExifData = async () => {
    if (!image) return;

    setLoading(true);
    try {
      const result = await window.electronAPI.readImageFile(image.path);
      if (result.success && result.data) {
        // 将base64转换为Blob
        const base64Data = result.data;
        const mimeType = `image/${image.format || 'jpeg'}`;
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: mimeType });

        // 读取EXIF数据
        const exif = await exifr.parse(blob);
        setExifData(exif);
      }
    } catch (error) {
      console.error('读取EXIF数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const formatDate = (timestamp: number): string => {
    return new Date(timestamp).toLocaleString('zh-CN');
  };

  if (!image) return null;

  return (
    <Modal
      title="图片信息"
      open={visible}
      onCancel={onClose}
      footer={null}
      width={600}
    >
      <Spin spinning={loading}>
        <Descriptions column={1} bordered>
          <Descriptions.Item label="文件名">{image.name}</Descriptions.Item>
          <Descriptions.Item label="路径">{image.path}</Descriptions.Item>
          <Descriptions.Item label="文件大小">
            {formatFileSize(image.size)}
          </Descriptions.Item>
          {image.width && image.height && (
            <Descriptions.Item label="尺寸">
              {image.width} × {image.height} 像素
            </Descriptions.Item>
          )}
          {image.format && (
            <Descriptions.Item label="格式">
              {image.format.toUpperCase()}
            </Descriptions.Item>
          )}
          <Descriptions.Item label="修改时间">
            {formatDate(image.modifiedTime)}
          </Descriptions.Item>
        </Descriptions>

        {exifData && Object.keys(exifData).length > 0 && (
          <>
            <div style={{ marginTop: 16, marginBottom: 8, fontWeight: 'bold' }}>
              EXIF 信息
            </div>
            <Descriptions column={1} bordered>
              {exifData.Make && (
                <Descriptions.Item label="相机品牌">
                  {exifData.Make}
                </Descriptions.Item>
              )}
              {exifData.Model && (
                <Descriptions.Item label="相机型号">
                  {exifData.Model}
                </Descriptions.Item>
              )}
              {exifData.DateTimeOriginal && (
                <Descriptions.Item label="拍摄时间">
                  {exifData.DateTimeOriginal}
                </Descriptions.Item>
              )}
              {exifData.ISO && (
                <Descriptions.Item label="ISO">
                  {exifData.ISO}
                </Descriptions.Item>
              )}
              {exifData.FNumber && (
                <Descriptions.Item label="光圈">
                  f/{exifData.FNumber}
                </Descriptions.Item>
              )}
              {exifData.ExposureTime && (
                <Descriptions.Item label="快门速度">
                  {exifData.ExposureTime} 秒
                </Descriptions.Item>
              )}
              {exifData.FocalLength && (
                <Descriptions.Item label="焦距">
                  {exifData.FocalLength} mm
                </Descriptions.Item>
              )}
              {exifData.GPSLatitude && exifData.GPSLongitude && (
                <Descriptions.Item label="GPS坐标">
                  {exifData.GPSLatitude}, {exifData.GPSLongitude}
                </Descriptions.Item>
              )}
            </Descriptions>
          </>
        )}
      </Spin>
    </Modal>
  );
};

export default ImageInfoModal;



