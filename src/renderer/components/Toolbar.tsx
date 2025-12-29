import React from 'react';
import { Button, Space, Divider } from 'antd';
import {
  FolderOutlined,
  AppstoreOutlined,
  UnorderedListOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import './Toolbar.css';

interface ToolbarProps {
  onSelectFolders: () => void;
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  selectedCount: number;
  onDelete: () => void;
}

const Toolbar: React.FC<ToolbarProps> = ({
  onSelectFolders,
  viewMode,
  onViewModeChange,
  selectedCount,
  onDelete,
}) => {
  return (
    <div className="toolbar">
      <Space>
        <Button
          type="text"
          icon={<FolderOutlined />}
          onClick={onSelectFolders}
        >
          选择文件夹
        </Button>
        <Divider type="vertical" />
        <Button
          type={viewMode === 'grid' ? 'primary' : 'text'}
          icon={<AppstoreOutlined />}
          onClick={() => onViewModeChange('grid')}
        >
          网格视图
        </Button>
        <Button
          type={viewMode === 'list' ? 'primary' : 'text'}
          icon={<UnorderedListOutlined />}
          onClick={() => onViewModeChange('list')}
        >
          列表视图
        </Button>
        {selectedCount > 0 && (
          <>
            <Divider type="vertical" />
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              onClick={onDelete}
            >
              删除 ({selectedCount})
            </Button>
          </>
        )}
      </Space>
    </div>
  );
};

export default Toolbar;



