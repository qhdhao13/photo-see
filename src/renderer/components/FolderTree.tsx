import React from 'react';
import { Tree, Button, Space } from 'antd';
import { FolderOutlined, PlusOutlined } from '@ant-design/icons';
import type { DataNode } from 'antd/es/tree';
import './FolderTree.css';

interface FolderTreeProps {
  folders: string[];
  onFoldersChange: (folders: string[]) => void;
  onScan: (folders: string[]) => void;
}

const FolderTree: React.FC<FolderTreeProps> = ({
  folders,
  onFoldersChange,
  onScan,
}) => {
  // 选择文件夹
  const handleSelectFolder = async () => {
    try {
      // 检查 electronAPI 是否可用
      if (!window.electronAPI || !window.electronAPI.selectFolder) {
        console.error('electronAPI 不可用');
        return;
      }

      const selectedFolders = await window.electronAPI.selectFolder();
      if (selectedFolders && selectedFolders.length > 0) {
        onFoldersChange([...folders, ...selectedFolders]);
        onScan([...folders, ...selectedFolders]);
      }
    } catch (error) {
      console.error('选择文件夹失败:', error);
    }
  };

  // 构建树形数据
  const treeData: DataNode[] = folders.map((folder, index) => ({
    title: folder.split('/').pop() || folder,
    key: `folder-${index}`,
    icon: <FolderOutlined />,
    isLeaf: true,
  }));

  // 移除文件夹
  const handleRemoveFolder = (key: string) => {
    const index = parseInt(key.split('-')[1]);
    const newFolders = folders.filter((_, i) => i !== index);
    onFoldersChange(newFolders);
  };

  return (
    <div className="folder-tree">
      <div className="folder-tree-header">
        <Space>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleSelectFolder}
            size="small"
          >
            添加文件夹
          </Button>
        </Space>
      </div>
      <div className="folder-tree-content">
        {folders.length === 0 ? (
          <div className="folder-tree-empty">
            <p>请选择要扫描的文件夹</p>
          </div>
        ) : (
          <Tree
            showIcon
            treeData={treeData}
            onRightClick={({ node }) => {
              // 右键菜单可以在这里实现
            }}
          />
        )}
      </div>
    </div>
  );
};

export default FolderTree;



