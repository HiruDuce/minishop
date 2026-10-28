import React from 'react';
import { Tag } from 'antd';
import { ORDER_STATUS } from '../../config/constants';

interface OrderStatusTagProps {
  status: string;
}

export const OrderStatusTag: React.FC<OrderStatusTagProps> = ({ status }) => {
  const item = ORDER_STATUS[status];
  return <Tag color={item?.color ?? 'default'}>{item?.label ?? status}</Tag>;
};

export default OrderStatusTag;
