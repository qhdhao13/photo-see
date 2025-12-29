import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import { fileScanner } from './fileScanner';
import { ImageInfo, ScanOptions } from '../shared/types';
import * as fs from 'fs';
import trash from 'trash';

// 保持窗口对象的全局引用，避免被垃圾回收
let mainWindow: BrowserWindow | null = null;

// 创建主窗口
function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    titleBarStyle: 'hiddenInset', // macOS原生风格标题栏
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  // 开发环境加载Vite开发服务器，生产环境加载打包后的文件
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools(); // 开发模式下打开开发者工具
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Electron初始化完成后创建窗口
app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    // macOS上，当点击dock图标且没有其他窗口打开时，重新创建窗口
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// 所有窗口关闭时退出应用（macOS除外）
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC处理器：选择文件夹
ipcMain.handle('select-folder', async () => {
  try {
    // 如果主窗口不存在，使用 null 作为父窗口（Electron 允许传入 null）
    const result = mainWindow 
      ? await dialog.showOpenDialog(mainWindow, {
          properties: ['openDirectory', 'multiSelections'],
        })
      : await dialog.showOpenDialog({
          properties: ['openDirectory', 'multiSelections'],
        });

    if (!result.canceled && result.filePaths) {
      return result.filePaths;
    }
    return [];
  } catch (error) {
    console.error('选择文件夹失败:', error);
    // 返回空数组而不是抛出错误，让前端处理
    return [];
  }
});

// IPC处理器：扫描图片
ipcMain.handle('scan-images', async (_event, options: ScanOptions) => {
  try {
    const images = await fileScanner.scanFolders(options);
    return { success: true, images };
  } catch (error) {
    console.error('扫描图片失败:', error);
    return { success: false, error: (error as Error).message, images: [] };
  }
});

// IPC处理器：获取图片信息
ipcMain.handle('get-image-info', async (_event, imagePath: string) => {
  try {
    const info = await fileScanner.getImageInfo(imagePath);
    return { success: true, info };
  } catch (error) {
    console.error('获取图片信息失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

// IPC处理器：删除图片到回收站
ipcMain.handle('delete-image', async (_event, imagePath: string) => {
  try {
    // 检查文件是否存在
    if (!fs.existsSync(imagePath)) {
      return { success: false, error: '文件不存在' };
    }

    // 使用trash包删除到macOS回收站
    await trash(imagePath);
    return { success: true };
  } catch (error) {
    console.error('删除图片失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

// IPC处理器：批量删除图片
ipcMain.handle('delete-images', async (_event, imagePaths: string[]) => {
  try {
    const results = [];
    for (const imagePath of imagePaths) {
      if (fs.existsSync(imagePath)) {
        await trash(imagePath);
        results.push({ path: imagePath, success: true });
      } else {
        results.push({ path: imagePath, success: false, error: '文件不存在' });
      }
    }
    return { success: true, results };
  } catch (error) {
    console.error('批量删除图片失败:', error);
    return { success: false, error: (error as Error).message, results: [] };
  }
});

// IPC处理器：读取图片文件（用于在渲染进程中显示）
ipcMain.handle('read-image-file', async (_event, imagePath: string) => {
  try {
    const buffer = fs.readFileSync(imagePath);
    return { success: true, data: buffer.toString('base64') };
  } catch (error) {
    console.error('读取图片文件失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

// IPC处理器：保存裁剪后的图片
ipcMain.handle('save-cropped-image', async (_event, imagePath: string, imageData: string) => {
  try {
    // imageData是base64编码的图片数据
    const buffer = Buffer.from(imageData, 'base64');
    
    // 生成新文件名（添加_cropped后缀）
    const ext = path.extname(imagePath);
    const nameWithoutExt = path.basename(imagePath, ext);
    const dir = path.dirname(imagePath);
    const newPath = path.join(dir, `${nameWithoutExt}_cropped${ext}`);

    fs.writeFileSync(newPath, buffer);
    return { success: true, path: newPath };
  } catch (error) {
    console.error('保存裁剪图片失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

