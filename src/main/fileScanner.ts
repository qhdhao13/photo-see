import * as fs from 'fs';
import * as path from 'path';
import sharp from 'sharp';
import { ImageInfo, ScanOptions } from '../shared/types';

// 支持的图片格式
const SUPPORTED_FORMATS = [
  'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 
  'svg', 'tiff', 'tif', 'ico', 'heic', 'heif'
];

class FileScanner {
  /**
   * 扫描指定文件夹中的图片
   */
  async scanFolders(options: ScanOptions): Promise<ImageInfo[]> {
    const images: ImageInfo[] = [];
    const scannedPaths = new Set<string>(); // 避免重复扫描

    for (const folderPath of options.folders) {
      if (options.recursive) {
        await this.scanFolderRecursive(folderPath, images, scannedPaths, options);
      } else {
        await this.scanFolder(folderPath, images, scannedPaths, options);
      }
    }

    return images;
  }

  /**
   * 递归扫描文件夹
   */
  private async scanFolderRecursive(
    folderPath: string,
    images: ImageInfo[],
    scannedPaths: Set<string>,
    options: ScanOptions
  ): Promise<void> {
    try {
      // 避免重复扫描和循环引用
      const normalizedPath = path.resolve(folderPath);
      if (scannedPaths.has(normalizedPath)) {
        return;
      }
      scannedPaths.add(normalizedPath);

      const entries = fs.readdirSync(folderPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(folderPath, entry.name);

        try {
          if (entry.isDirectory()) {
            // 递归扫描子文件夹
            await this.scanFolderRecursive(fullPath, images, scannedPaths, options);
          } else if (entry.isFile()) {
            // 检查是否为图片文件
            if (this.isImageFile(entry.name, options.formats)) {
              const imageInfo = await this.getImageInfo(fullPath);
              if (imageInfo) {
                images.push(imageInfo);
              }
            }
          }
        } catch (error) {
          // 忽略无法访问的文件或文件夹（权限问题等）
          console.warn(`无法访问: ${fullPath}`, error);
        }
      }
    } catch (error) {
      console.error(`扫描文件夹失败: ${folderPath}`, error);
    }
  }

  /**
   * 扫描单个文件夹（非递归）
   */
  private async scanFolder(
    folderPath: string,
    images: ImageInfo[],
    scannedPaths: Set<string>,
    options: ScanOptions
  ): Promise<void> {
    try {
      const normalizedPath = path.resolve(folderPath);
      if (scannedPaths.has(normalizedPath)) {
        return;
      }
      scannedPaths.add(normalizedPath);

      const entries = fs.readdirSync(folderPath, { withFileTypes: true });

      for (const entry of entries) {
        if (entry.isFile() && this.isImageFile(entry.name, options.formats)) {
          const fullPath = path.join(folderPath, entry.name);
          try {
            const imageInfo = await this.getImageInfo(fullPath);
            if (imageInfo) {
              images.push(imageInfo);
            }
          } catch (error) {
            console.warn(`获取图片信息失败: ${fullPath}`, error);
          }
        }
      }
    } catch (error) {
      console.error(`扫描文件夹失败: ${folderPath}`, error);
    }
  }

  /**
   * 检查文件是否为图片
   */
  private isImageFile(fileName: string, customFormats?: string[]): boolean {
    const ext = path.extname(fileName).toLowerCase().slice(1); // 移除点号
    const formats = customFormats || SUPPORTED_FORMATS;
    return formats.includes(ext);
  }

  /**
   * 获取图片信息
   */
  async getImageInfo(imagePath: string): Promise<ImageInfo | null> {
    try {
      const stats = fs.statSync(imagePath);
      const fileName = path.basename(imagePath);

      // 使用sharp获取图片尺寸和格式
      let width: number | undefined;
      let height: number | undefined;
      let format: string | undefined;

      try {
        const metadata = await sharp(imagePath).metadata();
        width = metadata.width;
        height = metadata.height;
        format = metadata.format;
      } catch (error) {
        // 某些格式（如SVG）可能无法用sharp读取，使用文件扩展名
        const ext = path.extname(imagePath).toLowerCase().slice(1);
        format = ext;
      }

      return {
        path: imagePath,
        name: fileName,
        size: stats.size,
        width,
        height,
        modifiedTime: stats.mtimeMs,
        format,
      };
    } catch (error) {
      console.error(`获取图片信息失败: ${imagePath}`, error);
      return null;
    }
  }
}

export const fileScanner = new FileScanner();

