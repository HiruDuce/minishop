import React, { useEffect, useState } from 'react';
import {
  ModalForm,
  ProFormText,
} from '@ant-design/pro-components';
import {
  Button,
  Card,
  Col,
  Empty,
  message,
  Popconfirm,
  Row,
  Space,
  Spin,
} from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  EnvironmentOutlined,
  PhoneOutlined,
  PlusOutlined,
  UserOutlined,
} from '@ant-design/icons';
import {
  callCreateAddress,
  callDeleteAddress,
  callFetchAddresses,
  callUpdateAddress,
} from '../../config/api';

export const Address: React.FC = () => {
  const [addresses, setAddresses] = useState<IAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [currentRecord, setCurrentRecord] = useState<IAddress | null>(null);

  const fetchAddressList = async () => {
    setLoading(true);
    try {
      const res = await callFetchAddresses();
      if (res?.data) {
        setAddresses(res.data);
      }
    } catch (err: any) {
      message.error(err?.message || 'Không thể tải danh sách địa chỉ');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddressList();
  }, []);

  const handleDelete = async (id: number) => {
    try {
      await callDeleteAddress(id);
      message.success('Xóa địa chỉ thành công');
      fetchAddressList();
    } catch (err: any) {
      message.error(err?.message || 'Xóa địa chỉ thất bại');
    }
  };

  return (
    <div className="client-container" style={{ padding: '24px 16px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 24,
        }}
      >
        <h2>
          <EnvironmentOutlined style={{ marginRight: 8 }} />
          Sổ địa chỉ nhận hàng
        </h2>

        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setCurrentRecord(null);
            setModalOpen(true);
          }}
        >
          Thêm địa chỉ mới
        </Button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0' }}>
          <Spin size="large" />
        </div>
      ) : addresses.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: '40px 0' }}>
          <Empty description="Bạn chưa lưu địa chỉ nhận hàng nào">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setCurrentRecord(null);
                setModalOpen(true);
              }}
            >
              Thêm địa chỉ đầu tiên
            </Button>
          </Empty>
        </Card>
      ) : (
        <Row gutter={[16, 16]}>
          {addresses.map((addr) => (
            <Col xs={24} sm={12} lg={8} key={addr.id}>
              <Card
                title={
                  <span>
                    <UserOutlined style={{ marginRight: 6 }} />
                    {addr.receiverName}
                  </span>
                }
                extra={
                  <Space>
                    <Button
                      type="text"
                      icon={<EditOutlined />}
                      onClick={() => {
                        setCurrentRecord(addr);
                        setModalOpen(true);
                      }}
                    />
                    <Popconfirm
                      title="Xóa địa chỉ này?"
                      onConfirm={() => handleDelete(addr.id)}
                      okText="Xóa"
                      cancelText="Hủy"
                    >
                      <Button type="text" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                  </Space>
                }
                style={{ height: '100%' }}
              >
                <p style={{ marginBottom: 8 }}>
                  <PhoneOutlined style={{ marginRight: 6, color: '#8c8c8c' }} />
                  <strong>{addr.phone}</strong>
                </p>
                <p style={{ color: '#595959', margin: 0 }}>
                  <EnvironmentOutlined
                    style={{ marginRight: 6, color: '#8c8c8c' }}
                  />
                  {addr.line}, {addr.city}
                </p>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      <ModalForm
        title={currentRecord ? 'Cập nhật địa chỉ' : 'Thêm địa chỉ nhận hàng'}
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setCurrentRecord(null);
        }}
        initialValues={currentRecord ?? {}}
        modalProps={{ destroyOnClose: true, maskClosable: false }}
        onFinish={async (values) => {
          try {
            const payload = {
              receiverName: values.receiverName.trim(),
              phone: values.phone.trim(),
              line: values.line.trim(),
              city: values.city.trim(),
            };

            if (currentRecord) {
              await callUpdateAddress(currentRecord.id, payload);
              message.success('Cập nhật địa chỉ thành công');
            } else {
              await callCreateAddress(payload);
              message.success('Thêm địa chỉ mới thành công');
            }
            fetchAddressList();
            return true;
          } catch (err: any) {
            message.error(err?.message || 'Có lỗi xảy ra, vui lòng thử lại');
            return false;
          }
        }}
      >
        <ProFormText
          name="receiverName"
          label="Tên người nhận"
          placeholder="VD: Nguyễn Văn A"
          rules={[{ required: true, message: 'Vui lòng nhập tên người nhận' }]}
        />

        <ProFormText
          name="phone"
          label="Số điện thoại"
          placeholder="VD: 0912345678"
          rules={[
            { required: true, message: 'Vui lòng nhập số điện thoại' },
            {
              pattern: /^0\d{9}$/,
              message: 'Số điện thoại phải có 10 số, bắt đầu bằng 0',
            },
          ]}
        />

        <ProFormText
          name="line"
          label="Địa chỉ cụ thể (Số nhà, tên đường)"
          placeholder="VD: 123 Đường Lê Lợi, Phường Bến Nghé"
          rules={[{ required: true, message: 'Vui lòng nhập địa chỉ cụ thể' }]}
        />

        <ProFormText
          name="city"
          label="Tỉnh / Thành phố"
          placeholder="VD: TP. Hồ Chí Minh"
          rules={[{ required: true, message: 'Vui lòng nhập tỉnh/thành phố' }]}
        />
      </ModalForm>
    </div>
  );
};
