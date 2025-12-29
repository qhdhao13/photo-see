import { contextBridge, ipcRenderer } from 'electron';
import { ImageInfo, ScanOptions } from '../shared/types';

// 暴露受保护的方法给渲染进程使用
contextBridge.exposeInMainWorld('electronAPI', {
  // 选择文件夹
  selectFolder: (): Promise<string[]> => 
    ipcRenderer.invoke('select-folder'),

  // 扫描图片
  scanImages: (options: ScanOptions): Promise<{ success: boolean; images: ImageInfo[]; error?: string }> =>
    ipcRenderer.invoke('scan-images', options),

  // 获取图片信息
  getImageInfo: (imagePath: string): Promise<{ success: boolean; info?: ImageInfo; error?: string }> =>
    ipcRenderer.invoke('get-image-info', imagePath),

  // 删除图片
  deleteImage: (imagePath: string): Promise<{ success: boolean; error?: string }> =>
    ipcRenderer.invoke('delete-image', imagePath),

  // 批量删除图片
  deleteImages: (imagePaths: string[]): Promise<{ success: boolean; results?: any[]; error?: string }> =>
    ipcRenderer.invoke('delete-images', imagePaths),

  // 读取图片文件
  readImageFile: (imagePath: string): Promise<{ success: boolean; data?: string; error?: string }> =>
    ipcRenderer.invoke('read-image-file', imagePath),

  // 保存裁剪后的图片
  saveCroppedImage: (imagePath: string, imageData: string): Promise<{ success: boolean; path?: string; error?: string }> =>
    ipcRenderer.invoke('save-cropped-image', imagePath, imageData),
});

// 类型声明（供TypeScript使用）
declare global {
  interface Window {
    electronAPI: {
      selectFolder: () => Promise<string[]>;
      scanImages: (options: ScanOptions) => Promise<{ success: boolean; images: ImageInfo[]; error?: string }>;
      getImageInfo: (imagePath: string) => Promise<{ success: boolean; info?: ImageInfo; error?: string }>;
      deleteImage: (imagePath: string) => Promise<{ success: boolean; error?: string }>;
      deleteImages: (imagePaths: string[]) => Promise<{ success: boolean; results?: any[]; error?: string }>;
      readImageFile: (imagePath: string) => Promise<{ success: boolean; data?: string; error?: string }>;
      saveCroppedImage: (imagePath: string, imageData: string) => Promise<{ success: boolean; path?: string; error?: string }>;
    };
  }
}

