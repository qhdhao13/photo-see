import React, { useState, useEffect } from 'react';
import { Layout, message } from 'antd';
import { ImageInfo } from '../shared/types';
import FolderTree from './components/FolderTree';
import ImageGallery from './components/ImageGallery';
import Toolbar from './components/Toolbar';
import StatusBar from './components/StatusBar';
import ImageViewer from './components/ImageViewer';
import ImageEditor from './components/ImageEditor';
import ImageInfoModal from './components/ImageInfoModal';
import './styles/App.css';

const { Sider, Content } = Layout;

const App: React.FC = () => {
  const [selectedFolders, setSelectedFolders] = useState<string[]>([]);
  const [images, setImages] = useState<ImageInfo[]>([]);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [viewingImage, setViewingImage] = useState<ImageInfo | null>(null);
  const [editingImage, setEditingImage] = useState<ImageInfo | null>(null);
  const [infoImage, setInfoImage] = useState<ImageInfo | null>(null);
  const [loading, setLoading] = useState(false);

  // 扫描图片
  const handleScan = async (folders: string[]) => {
    if (folders.length === 0) {
      message.warning('请先选择要扫描的文件夹');
      return;
    }

    setLoading(true);
    try {
      const result = await window.electronAPI.scanImages({
        folders,
        recursive: true,
      });

      if (result.success) {
        setImages(result.images);
        message.success(`扫描完成，找到 ${result.images.length} 张图片`);
      } else {
        message.error(`扫描失败: ${result.error}`);
      }
    } catch (error) {
      message.error('扫描过程中发生错误');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // 选择文件夹
  const handleSelectFolders = async () => {
    try {
      // 检查 electronAPI 是否可用
      if (!window.electronAPI || !window.electronAPI.selectFolder) {
        message.error('应用未正确初始化，请重启应用');
        console.error('electronAPI 不可用');
        return;
      }

      const folders = await window.electronAPI.selectFolder();
      if (folders && folders.length > 0) {
        setSelectedFolders(folders);
        await handleScan(folders);
      } else {
        // 用户取消选择时不显示错误
        console.log('用户取消了文件夹选择');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      message.error(`选择文件夹失败: ${errorMessage}`);
      console.error('选择文件夹错误:', error);
    }
  };

  // 删除图片
  const handleDeleteImages = async (imagePaths: string[]) => {
    if (imagePaths.length === 0) return;

    try {
      const result = await window.electronAPI.deleteImages(imagePaths);
      if (result.success) {
        // 从列表中移除已删除的图片
        setImages(prev => prev.filter(img => !imagePaths.includes(img.path)));
        setSelectedImages([]);
        message.success(`已删除 ${imagePaths.length} 张图片到回收站`);
      } else {
        message.error(`删除失败: ${result.error}`);
      }
    } catch (error) {
      message.error('删除过程中发生错误');
      console.error(error);
    }
  };

  // 打开图片查看器
  const handleViewImage = (image: ImageInfo) => {
    setViewingImage(image);
  };

  // 关闭图片查看器
  const handleCloseViewer = () => {
    setViewingImage(null);
  };

  // 切换到下一张/上一张图片
  const handleNavigateImage = (direction: 'prev' | 'next') => {
    if (!viewingImage) return;

    const currentIndex = images.findIndex(img => img.path === viewingImage.path);
    if (currentIndex === -1) return;

    let newIndex: number;
    if (direction === 'next') {
      newIndex = (currentIndex + 1) % images.length;
    } else {
      newIndex = currentIndex - 1;
      if (newIndex < 0) newIndex = images.length - 1;
    }

    setViewingImage(images[newIndex]);
  };

  // 打开图片编辑器（裁剪）
  const handleEditImage = (image: ImageInfo) => {
    setEditingImage(image);
    setViewingImage(null); // 关闭查看器
  };

  // 关闭图片编辑器
  const handleCloseEditor = () => {
    setEditingImage(null);
  };

  // 保存裁剪后的图片
  const handleSaveCroppedImage = async (blob: Blob) => {
    if (!editingImage) return;

    try {
      // 将Blob转换为base64
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = (reader.result as string).split(',')[1]; // 移除data:image/...;base64,前缀
        
        const result = await window.electronAPI.saveCroppedImage(editingImage.path, base64Data);
        if (result.success) {
          message.success('裁剪图片已保存');
          // 重新扫描以更新图片列表
          if (selectedFolders.length > 0) {
            await handleScan(selectedFolders);
          }
        } else {
          message.error(`保存失败: ${result.error}`);
        }
      };
      reader.onerror = () => {
        message.error('读取图片数据失败');
      };
      reader.readAsDataURL(blob);
    } catch (error) {
      console.error('保存裁剪图片失败:', error);
      message.error('保存裁剪图片失败');
    }
  };

  return (
    <Layout className="app-layout">
      <Toolbar
        onSelectFolders={handleSelectFolders}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        selectedCount={selectedImages.length}
        onDelete={() => handleDeleteImages(selectedImages)}
      />
      <Layout>
        <Sider width={250} className="sidebar">
          <FolderTree
            folders={selectedFolders}
            onFoldersChange={setSelectedFolders}
            onScan={handleScan}
          />
        </Sider>
        <Content className="content">
          <ImageGallery
            images={images}
            viewMode={viewMode}
            loading={loading}
            selectedImages={selectedImages}
            onSelectImages={setSelectedImages}
            onViewImage={handleViewImage}
            onDeleteImages={handleDeleteImages}
            onEditImage={handleEditImage}
            onViewInfo={(image) => setInfoImage(image)}
          />
        </Content>
      </Layout>
      <StatusBar
        totalImages={images.length}
        selectedCount={selectedImages.length}
      />
      {viewingImage && (
        <ImageViewer
          image={viewingImage}
          images={images}
          onClose={handleCloseViewer}
          onNavigate={handleNavigateImage}
          onEditImage={handleEditImage}
        />
      )}
      {editingImage && (
        <ImageEditor
          image={editingImage}
          onClose={handleCloseEditor}
          onSave={handleSaveCroppedImage}
        />
      )}
      <ImageInfoModal
        image={infoImage}
        visible={!!infoImage}
        onClose={() => setInfoImage(null)}
      />
    </Layout>
  );
};

export default App;

