import React, { useRef, useState } from 'react';
import {
  type ActionType,
  type ProColumns,
  ProTable,
} from '@ant-design/pro-components';
import {
  Button,
  Card,
  Descriptions,
  Divider,
  Drawer,
  Input,
  message,
  Popconfirm,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  Timeline,
} from 'antd';
import { EyeOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  callFetchOrderById,
  callFetchOrders,
  callUpdateOrderStatus,
} from '../../config/api';
import { ALL_PERMISSIONS, formatVnd, ORDER_STATUS } from '../../config/constants';
import { Access } from '../../components/share/Access';
import { OrderStatusTag } from '../../components/share/OrderStatusTag';

export const OrderPage: React.FC = () => {
  const actionRef = useRef<ActionType>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [orderDetail, setOrderDetail] = useState<IOrder | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [nextStatus, setNextStatus] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchOrderDetail = async (id: number) => {
    setDrawerLoading(true);
    try {
      const res = await callFetchOrderById(id);
      if (res?.data) {
        setOrderDetail(res.data);
        if (res.data.allowedNext && res.data.allowedNext.length > 0) {
          setNextStatus(res.data.allowedNext[0]);
        } else {
          setNextStatus(null);
        }
      }
    } catch (err: any) {
      message.error(err?.message || 'Không thể tải chi tiết đơn hàng');
    } finally {
      setDrawerLoading(false);
    }
  };

  const handleOpenDrawer = (record: IOrder) => {
    setSelectedOrderId(record.id);
    setDrawerOpen(true);
    setStatusNote('');
    fetchOrderDetail(record.id);
  };

  const handleUpdateStatus = async () => {
    if (!orderDetail || !nextStatus) return;
    setUpdating(true);
    try {
      await callUpdateOrderStatus(orderDetail.id, nextStatus, statusNote.trim() || undefined);
      message.success('Cập nhật trạng thái đơn hàng thành công');
      setStatusNote('');
      fetchOrderDetail(orderDetail.id);
      actionRef.current?.reload();
    } catch (err: any) {
      message.error(err?.message || 'Cập nhật trạng thái thất bại');
      fetchOrderDetail(orderDetail.id);
    } finally {
      setUpdating(false);
    }
  };

  const statusValueEnum = Object.keys(ORDER_STATUS).reduce(
    (acc, key) => {
      acc[key] = { text: ORDER_STATUS[key].label };
      return acc;
    },
    {} as Record<string, { text: string }>,
  );

  const columns: ProColumns<IOrder>[] = [
    {
      title: 'Mã đơn',
      dataIndex: 'id',
      width: 90,
      hideInSearch: true,
      render: (_, record) => <strong>#{record.id}</strong>,
    },
    {
      title: 'Khách hàng',
      dataIndex: 'user',
      hideInSearch: true,
      render: (_, record) =>
        record.user ? (
          <div>
            <div>{record.user.name}</div>
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>{record.user.email}</div>
          </div>
        ) : (
          '-'
        ),
    },
    {
      title: 'Số món',
      dataIndex: 'itemsCount',
      hideInSearch: true,
      width: 90,
      render: (_, record) => record._count?.items ?? record.items?.length ?? 0,
    },
    {
      title: 'Tổng tiền',
      dataIndex: 'totalAmount',
      hideInSearch: true,
      render: (_, record) => (
        <span style={{ fontWeight: 600, color: '#f5222d' }}>
          {formatVnd(record.totalAmount)}
        </span>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: statusValueEnum,
      render: (_, record) => <OrderStatusTag status={record.status} />,
    },
    {
      title: 'Ngày đặt',
      dataIndex: 'createdAt',
      hideInSearch: true,
      render: (_, record) =>
        record.createdAt
          ? dayjs(record.createdAt).format('DD/MM/YYYY HH:mm')
          : '-',
    },
    {
      title: 'Hành động',
      valueType: 'option',
      width: 100,
      render: (_, record) => (
        <Button
          type="text"
          icon={<EyeOutlined />}
          onClick={() => handleOpenDrawer(record)}
        >
          Xem
        </Button>
      ),
    },
  ];

  const itemColumns = [
    {
      title: 'Tên món',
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
      render: (_: any, item: IOrderItem) => (
        <strong>{formatVnd(item.unitPrice * item.quantity)}</strong>
      ),
    },
  ];

  return (
    <div>
      <ProTable<IOrder>
        headerTitle="Danh sách đơn hàng"
        actionRef={actionRef}
        rowKey="id"
        columns={columns}
        request={async (params) => {
          const query: any = {
            current: params.current,
            pageSize: params.pageSize,
          };
          if (params.status) query.status = params.status;

          const res = await callFetchOrders(query);
          return {
            data: res.data?.result || [],
            total: res.data?.meta?.total || 0,
            success: true,
          };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
      />

      <Drawer
        title={
          orderDetail ? (
            <Space>
              <span>Chi tiết đơn hàng #{orderDetail.id}</span>
              <OrderStatusTag status={orderDetail.status} />
            </Space>
          ) : (
            'Chi tiết đơn hàng'
          )
        }
        open={drawerOpen}
        width={750}
        onClose={() => {
          setDrawerOpen(false);
          setOrderDetail(null);
          setSelectedOrderId(null);
        }}
      >
        {drawerLoading ? (
          <div style={{ textAlign: 'center', padding: '50px 0' }}>
            <Spin size="large" />
          </div>
        ) : orderDetail ? (
          <div>
            <Descriptions title="Thông tin giao hàng" bordered size="small" column={2}>
              <Descriptions.Item label="Người đặt">
                {orderDetail.user?.name} ({orderDetail.user?.email})
              </Descriptions.Item>
              <Descriptions.Item label="Người nhận">
                {orderDetail.shippingName}
              </Descriptions.Item>
              <Descriptions.Item label="Số điện thoại">
                {orderDetail.shippingPhone}
              </Descriptions.Item>
              <Descriptions.Item label="Thời gian đặt">
                {dayjs(orderDetail.createdAt).format('DD/MM/YYYY HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="Địa chỉ giao hàng" span={2}>
                {orderDetail.shippingAddress}
              </Descriptions.Item>
              {orderDetail.status === 'PENDING' && (
                <Descriptions.Item label="Hạn thanh toán" span={2}>
                  <span style={{ color: '#fa8c16', fontWeight: 600 }}>
                    {dayjs(orderDetail.expiresAt).format('DD/MM/YYYY HH:mm:ss')}
                  </span>
                </Descriptions.Item>
              )}
              {orderDetail.paidAt && (
                <Descriptions.Item label="Thời gian thanh toán" span={2}>
                  <span style={{ color: '#52c41a' }}>
                    {dayjs(orderDetail.paidAt).format('DD/MM/YYYY HH:mm:ss')}
                  </span>
                </Descriptions.Item>
              )}
            </Descriptions>

            <Divider style={{ margin: '18px 0' }} />

            <h4 style={{ marginBottom: 12 }}>Danh sách sản phẩm</h4>
            <Table
              dataSource={orderDetail.items || []}
              columns={itemColumns}
              rowKey="id"
              pagination={false}
              size="small"
              summary={() => (
                <Table.Summary.Row>
                  <Table.Summary.Cell index={0} colSpan={3}>
                    <strong>Tổng tiền thanh toán</strong>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={1}>
                    <strong style={{ color: '#f5222d', fontSize: 16 }}>
                      {formatVnd(orderDetail.totalAmount)}
                    </strong>
                  </Table.Summary.Cell>
                </Table.Summary.Row>
              )}
            />

            <Divider style={{ margin: '18px 0' }} />

            <h4 style={{ marginBottom: 12 }}>Lịch sử trạng thái</h4>
            <Timeline
              items={orderDetail.history?.map((h) => ({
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
                    <div style={{ marginTop: 4, fontSize: 13 }}>
                      Thực hiện bởi: <strong>{h.changedBy ?? 'Hệ thống'}</strong>
                    </div>
                    {h.note && (
                      <div style={{ marginTop: 2, color: '#595959', fontStyle: 'italic' }}>
                        Ghi chú: {h.note}
                      </div>
                    )}
                  </div>
                ),
              }))}
            />

            <Divider style={{ margin: '18px 0' }} />

            <Access permission={ALL_PERMISSIONS.ORDERS.UPDATE_STATUS} hideChildren>
              <Card size="small" title="Cập nhật trạng thái đơn hàng" style={{ background: '#fafafa' }}>
                {!orderDetail.allowedNext || orderDetail.allowedNext.length === 0 ? (
                  <Tag color="default">Đơn đã kết thúc</Tag>
                ) : (
                  <Space direction="vertical" style={{ width: '100%' }} size="middle">
                    <div>
                      <div style={{ marginBottom: 6, fontWeight: 500 }}>
                        Chuyển sang trạng thái:
                      </div>
                      <Select
                        style={{ width: '100%' }}
                        value={nextStatus}
                        onChange={setNextStatus}
                        options={orderDetail.allowedNext.map((st) => ({
                          label: ORDER_STATUS[st]?.label || st,
                          value: st,
                        }))}
                      />
                    </div>

                    <div>
                      <div style={{ marginBottom: 6, fontWeight: 500 }}>Ghi chú:</div>
                      <Input.TextArea
                        rows={2}
                        maxLength={500}
                        placeholder="Nhập ghi chú cho việc thay đổi trạng thái này (tùy chọn)"
                        value={statusNote}
                        onChange={(e) => setStatusNote(e.target.value)}
                      />
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      {nextStatus === 'CANCELLED' ? (
                        <Popconfirm
                          title="Xác nhận hủy đơn hàng?"
                          description="Khi hủy đơn, toàn bộ sản phẩm trong đơn sẽ được tự động hoàn lại vào kho."
                          onConfirm={handleUpdateStatus}
                          okText="Hủy đơn"
                          cancelText="Không"
                        >
                          <Button type="primary" danger loading={updating}>
                            Cập nhật trạng thái
                          </Button>
                        </Popconfirm>
                      ) : (
                        <Button
                          type="primary"
                          loading={updating}
                          onClick={handleUpdateStatus}
                        >
                          Cập nhật trạng thái
                        </Button>
                      )}
                    </div>
                  </Space>
                )}
              </Card>
            </Access>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
};
