import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button, Card, Empty, Pagination, Space, Spin, Table, Tabs } from 'antd';
import { EyeOutlined, ShoppingOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { callFetchMyOrders } from '../../config/api';
import { formatVnd, ORDER_STATUS } from '../../config/constants';
import { OrderStatusTag } from '../../components/share/OrderStatusTag';

export const OrderList: React.FC = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<IOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [current, setCurrent] = useState(1);
  const [pageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);

  const fetchOrders = async (page = current, status = statusFilter) => {
    setLoading(true);
    try {
      const query: any = {
        current: page,
        pageSize,
      };
      if (status !== 'ALL') {
        query.status = status;
      }
      const res = await callFetchMyOrders(query);
      if (res?.data) {
        setOrders(res.data.result || []);
        setTotal(res.data.meta?.total || 0);
      }
    } catch {
      setOrders([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders(current, statusFilter);
  }, [current, statusFilter]);

  const handleTabChange = (key: string) => {
    setStatusFilter(key);
    setCurrent(1);
  };

  const tabItems = [
    { key: 'ALL', label: 'Tất cả' },
    ...Object.keys(ORDER_STATUS).map((key) => ({
      key,
      label: ORDER_STATUS[key].label,
    })),
  ];

  const columns = [
    {
      title: 'Mã đơn',
      dataIndex: 'id',
      key: 'id',
      width: 100,
      render: (id: number) => <strong>#{id}</strong>,
    },
    {
      title: 'Ngày đặt',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (val: string) => dayjs(val).format('DD/MM/YYYY HH:mm'),
    },
    {
      title: 'Người nhận',
      key: 'recipient',
      render: (_: any, record: IOrder) => (
        <div>
          <div>{record.shippingName}</div>
          <div style={{ fontSize: 12, color: '#8c8c8c' }}>
            {record.shippingPhone}
          </div>
        </div>
      ),
    },
    {
      title: 'Số món',
      key: 'itemsCount',
      width: 90,
      render: (_: any, record: IOrder) => record.items?.length ?? 0,
    },
    {
      title: 'Tổng tiền',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (amount: number) => (
        <strong style={{ color: '#f5222d' }}>{formatVnd(amount)}</strong>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => <OrderStatusTag status={status} />,
    },
    {
      title: 'Hành động',
      key: 'action',
      width: 110,
      render: (_: any, record: IOrder) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => navigate(`/account/orders/${record.id}`)}
        >
          Chi tiết
        </Button>
      ),
    },
  ];

  return (
    <div className="client-container" style={{ padding: '24px 16px' }}>
      <h2 style={{ marginBottom: 20 }}>
        <ShoppingOutlined style={{ marginRight: 8 }} />
        Đơn hàng của tôi
      </h2>

      <Card>
        <Tabs
          activeKey={statusFilter}
          onChange={handleTabChange}
          items={tabItems}
          style={{ marginBottom: 16 }}
        />

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <Spin size="large" />
          </div>
        ) : orders.length === 0 ? (
          <div style={{ padding: '40px 0', textAlign: 'center' }}>
            <Empty description="Chưa có đơn hàng nào">
              <Link to="/">
                <Button type="primary">Khám phá sản phẩm</Button>
              </Link>
            </Empty>
          </div>
        ) : (
          <>
            <Table
              dataSource={orders}
              columns={columns}
              rowKey="id"
              pagination={false}
              onRow={(record) => ({
                onClick: () => navigate(`/account/orders/${record.id}`),
                style: { cursor: 'pointer' },
              })}
            />

            {total > pageSize && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  marginTop: 24,
                }}
              >
                <Pagination
                  current={current}
                  pageSize={pageSize}
                  total={total}
                  showSizeChanger={false}
                  onChange={(page) => setCurrent(page)}
                />
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
};
