import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  message,
  Modal,
  Radio,
  Row,
  Space,
  Spin,
  Table,
} from 'antd';
import {
  CheckCircleOutlined,
  EnvironmentOutlined,
  PlusOutlined,
  ShoppingCartOutlined,
} from '@ant-design/icons';
import { callCreateAddress, callCreateOrder, callFetchAddresses } from '../../config/api';
import { formatVnd } from '../../config/constants';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { clearCart, type ICartItem } from '../../redux/slice/cartSlice';

export const Checkout: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const cartItems = useAppSelector((state) => state.cart.items);

  // Idempotency key created ONCE per checkout session (page load)
  const idempotencyKey = useRef(crypto.randomUUID());
  const placedRef = useRef(false);

  const [addresses, setAddresses] = useState<IAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [addressForm] = Form.useForm();

  // If cart is empty, redirect to /cart
  useEffect(() => {
    if (cartItems.length === 0 && !placedRef.current) {
      navigate('/cart', { replace: true });
    }
  }, [cartItems, navigate]);

  const fetchAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const res = await callFetchAddresses();
      if (res?.data) {
        setAddresses(res.data);
        if (res.data.length > 0) {
          const firstId = res.data[0].id;
          setSelectedAddressId((prev) => (prev === null ? firstId : prev));
        }
      }
    } catch {
      // ignore
    } finally {
      setLoadingAddresses(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const handleCreateAddress = async (values: any) => {
    try {
      const res = await callCreateAddress({
        receiverName: values.receiverName.trim(),
        phone: values.phone.trim(),
        line: values.line.trim(),
        city: values.city.trim(),
      });
      if (res?.data) {
        message.success('Thêm địa chỉ giao hàng thành công');
        setAddressModalOpen(false);
        addressForm.resetFields();
        await fetchAddresses();
        setSelectedAddressId(res.data.id);
      }
    } catch (err: any) {
      message.error(err?.message || 'Thêm địa chỉ thất bại');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      message.error('Vui lòng chọn địa chỉ giao hàng');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        addressId: selectedAddressId,
        items: cartItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      };

      const res = await callCreateOrder(payload, idempotencyKey.current);
      if (res?.data) {
        placedRef.current = true;
        dispatch(clearCart());
        message.success('Đặt hàng thành công!');
        navigate(`/account/orders/${res.data.id}`);
      }
    } catch (err: any) {
      message.error(err?.message || 'Đặt hàng thất bại, vui lòng thử lại');
      // Keeps cart and retains idempotencyKey for retry
    } finally {
      setSubmitting(false);
    }
  };

  const totalAmount = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  const columns = [
    {
      title: 'Sản phẩm',
      key: 'product',
      render: (_: any, item: ICartItem) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img
            src={item.imageUrl}
            alt={item.name}
            style={{
              width: 44,
              height: 44,
              objectFit: 'cover',
              borderRadius: 4,
              border: '1px solid #f0f0f0',
            }}
          />
          <div>
            <div style={{ fontWeight: 500 }}>{item.name}</div>
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>
              {formatVnd(item.price)} × {item.quantity}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Thành tiền',
      key: 'lineTotal',
      width: 130,
      render: (_: any, item: ICartItem) => (
        <strong style={{ color: '#f5222d' }}>
          {formatVnd(item.price * item.quantity)}
        </strong>
      ),
    },
  ];

  return (
    <div className="client-container" style={{ padding: '24px 16px' }}>
      <h2 style={{ marginBottom: 20 }}>
        <CheckCircleOutlined style={{ marginRight: 8, color: '#1677ff' }} />
        Thanh toán & Đặt hàng
      </h2>

      <Row gutter={[24, 24]}>
        {/* Left column: Address selection */}
        <Col xs={24} lg={14}>
          <Card
            title={
              <Space>
                <EnvironmentOutlined />
                <span>Địa chỉ giao hàng</span>
              </Space>
            }
            extra={
              <Button
                type="link"
                icon={<PlusOutlined />}
                onClick={() => setAddressModalOpen(true)}
              >
                Thêm địa chỉ mới
              </Button>
            }
          >
            {loadingAddresses ? (
              <div style={{ textAlign: 'center', padding: 20 }}>
                <Spin />
              </div>
            ) : addresses.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <p style={{ color: '#8c8c8c', marginBottom: 12 }}>
                  Bạn chưa có địa chỉ nhận hàng nào.
                </p>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => setAddressModalOpen(true)}
                >
                  Thêm địa chỉ giao hàng
                </Button>
              </div>
            ) : (
              <Radio.Group
                value={selectedAddressId}
                onChange={(e) => setSelectedAddressId(e.target.value)}
                style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                {addresses.map((addr) => (
                  <Radio
                    key={addr.id}
                    value={addr.id}
                    style={{
                      padding: '12px 16px',
                      border: '1px solid #f0f0f0',
                      borderRadius: 6,
                      background: selectedAddressId === addr.id ? '#e6f4ff' : '#fff',
                    }}
                  >
                    <div>
                      <strong>{addr.receiverName}</strong> - {addr.phone}
                    </div>
                    <div style={{ color: '#595959', fontSize: 13, marginTop: 4 }}>
                      {addr.line}, {addr.city}
                    </div>
                  </Radio>
                ))}
              </Radio.Group>
            )}
          </Card>
        </Col>

        {/* Right column: Order summary and checkout button */}
        <Col xs={24} lg={10}>
          <Card title="Tóm tắt đơn hàng">
            <Table
              dataSource={cartItems}
              columns={columns}
              rowKey="productId"
              pagination={false}
              size="small"
            />

            <Divider style={{ margin: '16px 0' }} />

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 8,
              }}
            >
              <span>Tổng số lượng:</span>
              <strong>
                {cartItems.reduce((sum, item) => sum + item.quantity, 0)} sản phẩm
              </strong>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 18,
                marginTop: 16,
                paddingTop: 16,
                borderTop: '1px solid #f0f0f0',
              }}
            >
              <strong>Tổng thanh toán:</strong>
              <strong style={{ color: '#f5222d', fontSize: 20 }}>
                {formatVnd(totalAmount)}
              </strong>
            </div>

            <Button
              type="primary"
              size="large"
              block
              style={{ marginTop: 24 }}
              icon={<ShoppingCartOutlined />}
              loading={submitting}
              onClick={handlePlaceOrder}
              disabled={addresses.length === 0}
            >
              Đặt hàng ngay
            </Button>
          </Card>
        </Col>
      </Row>

      {/* Modal for adding a new address */}
      <Modal
        title="Thêm địa chỉ giao hàng mới"
        open={addressModalOpen}
        onCancel={() => setAddressModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          form={addressForm}
          layout="vertical"
          onFinish={handleCreateAddress}
        >
          <Form.Item
            name="receiverName"
            label="Tên người nhận"
            rules={[{ required: true, message: 'Vui lòng nhập tên người nhận' }]}
          >
            <Input placeholder="VD: Nguyễn Văn A" />
          </Form.Item>

          <Form.Item
            name="phone"
            label="Số điện thoại"
            rules={[
              { required: true, message: 'Vui lòng nhập số điện thoại' },
              {
                pattern: /^0\d{9}$/,
                message: 'Số điện thoại phải có 10 số, bắt đầu bằng 0',
              },
            ]}
          >
            <Input placeholder="VD: 0912345678" />
          </Form.Item>

          <Form.Item
            name="line"
            label="Địa chỉ cụ thể (Số nhà, tên đường)"
            rules={[{ required: true, message: 'Vui lòng nhập địa chỉ cụ thể' }]}
          >
            <Input placeholder="VD: 123 Đường Lê Lợi, Phường Bến Nghé" />
          </Form.Item>

          <Form.Item
            name="city"
            label="Tỉnh / Thành phố"
            rules={[{ required: true, message: 'Vui lòng nhập tỉnh/thành phố' }]}
          >
            <Input placeholder="VD: TP. Hồ Chí Minh" />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setAddressModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit">
                Lưu địa chỉ
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
