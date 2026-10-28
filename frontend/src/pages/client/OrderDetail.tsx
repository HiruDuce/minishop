import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  Breadcrumb,
  Button,
  Card,
  Descriptions,
  Divider,
  message,
  Popconfirm,
  Result,
  Space,
  Spin,
  Table,
  Tag,
  Timeline,
} from 'antd';
import {
  ClockCircleOutlined,
  CloseCircleOutlined,
  CreditCardOutlined,
  ShoppingOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  callCancelOrder,
  callFetchMyOrderById,
  callPayOrder,
} from '../../config/api';
import { formatVnd } from '../../config/constants';
import { OrderStatusTag } from '../../components/share/OrderStatusTag';

export const OrderDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<IOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  const fetchOrder = async () => {
    if (!id) return;
    try {
      const res = await callFetchMyOrderById(Number(id));
      if (res?.data) {
        setOrder(res.data);
      } else {
        setOrder(null);
      }
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  // Countdown timer for PENDING orders
  useEffect(() => {
    if (!order || order.status !== 'PENDING' || !order.expiresAt) {
      setTimeLeft(null);
      return;
    }

    const calcRemaining = () => {
      const diff = Math.floor(
        (new Date(order.expiresAt).getTime() - Date.now()) / 1000,
      );
      return Math.max(0, diff);
    };

    const initial = calcRemaining();
    setTimeLeft(initial);

    let reloadTimer: ReturnType<typeof setTimeout> | null = null;

    if (initial <= 0) {
      reloadTimer = setTimeout(() => fetchOrder(), 3000);
      return () => {
        if (reloadTimer) clearTimeout(reloadTimer);
      };
    }

    const interval = setInterval(() => {
      const remaining = calcRemaining();
      setTimeLeft(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
        reloadTimer = setTimeout(() => fetchOrder(), 3000);
      }
    }, 1000);

    return () => {
      clearInterval(interval);
      if (reloadTimer) clearTimeout(reloadTimer);
    };
  }, [order?.status, order?.expiresAt]);

  const handlePay = async () => {
    if (!order) return;
    setPaying(true);
    try {
      await callPayOrder(order.id);
      message.success('Thanh toán đơn hàng thành công!');
      fetchOrder();
    } catch (err: any) {
      if (err?.statusCode === 409) {
        message.error('Đơn vừa thay đổi, vui lòng tải lại');
      } else {
        message.error(err?.message || 'Thanh toán thất bại');
      }
      fetchOrder();
    } finally {
      setPaying(false);
    }
  };

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      await callCancelOrder(order.id);
      message.success('Đã hủy đơn hàng thành công!');
      fetchOrder();
    } catch (err: any) {
      if (err?.statusCode === 409) {
        message.error('Đơn vừa thay đổi, vui lòng tải lại');
      } else {
        message.error(err?.message || 'Hủy đơn hàng thất bại');
      }
      fetchOrder();
    } finally {
      setCancelling(false);
    }
  };

  const formatCountdown = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="client-container" style={{ textAlign: 'center', padding: '100px 0' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="client-container" style={{ padding: '60px 0' }}>
        <Result
          status="404"
          title="Không tìm thấy đơn hàng"
          subTitle="Đơn hàng không tồn tại hoặc bạn không có quyền xem đơn hàng này."
          extra={
            <Link to="/account/orders">
              <Button type="primary">Danh sách đơn hàng của tôi</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const itemColumns = [
    {
      title: 'Sản phẩm',
      dataIndex: 'productName',
      key: 'productName',
    },
    {
      title: 'Đơn giá',
      dataIndex: 'unitPrice',
      key: 'unitPrice',
      render: (price: number) => formatVnd(price),
    },
    {
      title: 'Số lượng',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 90,
    },
    {
      title: 'Thành tiền',
      key: 'total',
      width: 150,
      render: (_: any, item: IOrderItem) => (
        <strong>{formatVnd(item.unitPrice * item.quantity)}</strong>
      ),
    },
  ];

  return (
    <div className="client-container" style={{ padding: '24px 16px' }}>
      <Breadcrumb
        style={{ marginBottom: 16 }}
        items={[
          { title: <Link to="/">Trang chủ</Link> },
          { title: <Link to="/account/orders">Đơn hàng của tôi</Link> },
          { title: `Đơn hàng #${order.id}` },
        ]}
      />

      <Card
        title={
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <Space>
              <ShoppingOutlined />
              <span>Chi tiết đơn hàng #{order.id}</span>
              <OrderStatusTag status={order.status} />
            </Space>

            {order.status === 'PENDING' && (
              <div style={{ fontSize: 14 }}>
                {timeLeft !== null && timeLeft > 0 ? (
                  <Tag color="orange" icon={<ClockCircleOutlined />} style={{ padding: '4px 10px', fontSize: 13 }}>
                    Hết hạn thanh toán sau: <strong>{formatCountdown(timeLeft)}</strong>
                  </Tag>
                ) : (
                  <Tag color="red" icon={<CloseCircleOutlined />} style={{ padding: '4px 10px', fontSize: 13 }}>
                    Đã hết hạn thanh toán
                  </Tag>
                )}
              </div>
            )}
          </div>
        }
        extra={
          order.status === 'PENDING' && (
            <Space>
              <Popconfirm
                title="Xác nhận hủy đơn hàng?"
                description="Bạn có chắc chắn muốn hủy đơn hàng này?"
                onConfirm={handleCancel}
                okText="Hủy đơn"
                cancelText="Không"
              >
                <Button danger loading={cancelling}>
                  Hủy đơn
                </Button>
              </Popconfirm>

              <Button
                type="primary"
                icon={<CreditCardOutlined />}
                loading={paying}
                onClick={handlePay}
                disabled={timeLeft !== null && timeLeft <= 0}
              >
                Thanh toán (giả lập)
              </Button>
            </Space>
          )
        }
      >
        <Descriptions title="Thông tin giao hàng" bordered size="small" column={2}>
          <Descriptions.Item label="Người nhận">
            <strong>{order.shippingName}</strong>
          </Descriptions.Item>
          <Descriptions.Item label="Số điện thoại">
            <strong>{order.shippingPhone}</strong>
          </Descriptions.Item>
          <Descriptions.Item label="Địa chỉ giao hàng" span={2}>
            {order.shippingAddress}
          </Descriptions.Item>
          <Descriptions.Item label="Thời gian đặt">
            {dayjs(order.createdAt).format('DD/MM/YYYY HH:mm:ss')}
          </Descriptions.Item>
          {order.paidAt && (
            <Descriptions.Item label="Thời gian thanh toán">
              <span style={{ color: '#52c41a' }}>
                {dayjs(order.paidAt).format('DD/MM/YYYY HH:mm:ss')}
              </span>
            </Descriptions.Item>
          )}
        </Descriptions>

        <Divider style={{ margin: '20px 0' }} />

        <h4 style={{ marginBottom: 12 }}>Danh sách sản phẩm</h4>
        <Table
          dataSource={order.items || []}
          columns={itemColumns}
          rowKey="id"
          pagination={false}
          size="small"
          summary={() => (
            <Table.Summary.Row>
              <Table.Summary.Cell index={0} colSpan={3}>
                <strong>Tổng thanh toán</strong>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={1}>
                <strong style={{ color: '#f5222d', fontSize: 18 }}>
                  {formatVnd(order.totalAmount)}
                </strong>
              </Table.Summary.Cell>
            </Table.Summary.Row>
          )}
        />

        <Divider style={{ margin: '20px 0' }} />

        <h4 style={{ marginBottom: 12 }}>Lịch sử trạng thái</h4>
        <Timeline
          items={order.history?.map((h) => ({
            color:
              h.toStatus === 'CANCELLED'
                ? 'red'
                : h.toStatus === 'DELIVERED'
                  ? 'green'
                  : 'blue',
            children: (
              <div>
                <div>
                  {h.fromStatus ? (
                    <>
                      <OrderStatusTag status={h.fromStatus} /> →{' '}
                    </>
                  ) : null}
                  <OrderStatusTag status={h.toStatus} />
                  <span style={{ marginLeft: 8, fontSize: 12, color: '#8c8c8c' }}>
                    {dayjs(h.createdAt).format('DD/MM/YYYY HH:mm:ss')}
                  </span>
                </div>
                <div style={{ marginTop: 2, fontSize: 13 }}>
                  Thực hiện: <strong>{h.changedBy ?? 'Hệ thống'}</strong>
                </div>
                {h.note && (
                  <div style={{ color: '#595959', fontStyle: 'italic', marginTop: 2 }}>
                    Ghi chú: {h.note}
                  </div>
                )}
              </div>
            ),
          }))}
        />
      </Card>
    </div>
  );
};
