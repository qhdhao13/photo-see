import React from 'react';
import './StatusBar.css';

interface StatusBarProps {
  totalImages: number;
  selectedCount: number;
}

const StatusBar: React.FC<StatusBarProps> = ({ totalImages, selectedCount }) => {
  return (
    <div className="status-bar">
      <span>
        共 {totalImages} 张图片
        {selectedCount > 0 && ` | 已选择 ${selectedCount} 张`}
      </span>
    </div>
  );
};

export default StatusBar;



