// 共享类型定义

// 图片信息接口
export interface ImageInfo {
  path: string;           // 图片完整路径
  name: string;           // 文件名
  size: number;           // 文件大小（字节）
  width?: number;         // 图片宽度
  height?: number;        // 图片高度
  modifiedTime: number;   // 修改时间（时间戳）
  format?: string;        // 图片格式
}

// 文件夹信息接口
export interface FolderInfo {
  path: string;           // 文件夹路径
  name: string;           // 文件夹名称
}

// 扫描选项接口
export interface ScanOptions {
  folders: string[];      // 要扫描的文件夹路径
  recursive: boolean;     // 是否递归扫描子文件夹
  formats?: string[];     // 支持的图片格式（可选，默认支持所有常见格式）
}

// IPC通信消息类型
export interface IPCMessage {
  type: string;
  data?: any;
}

