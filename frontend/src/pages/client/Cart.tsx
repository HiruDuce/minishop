import React from 'react';
import { Link, useNavigate } from 'react-router';
import { Button, Empty, InputNumber, Popconfirm, Table } from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, ShoppingCartOutlined } from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { removeFromCart, updateQuantity, type ICartItem } from '../../redux/slice/cartSlice';
import { formatVnd } from '../../config/constants';
import styles from './ClientPages.module.scss';

export const Cart: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.cart.items);
  const isAuthenticated = useAppSelector((state) => state.account.isAuthenticated);

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  const handleCheckout = () => {
    if (!isAuthenticated) {
      navigate('/login?callback=/checkout');
    } else {
      navigate('/checkout');
    }
  };

  const columns = [
    {
      title: 'Sản phẩm',
      key: 'product',
      render: (_: any, record: ICartItem) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img
            src={record.imageUrl}
            alt={record.name}
            style={{
              width: 54,
              height: 54,
              objectFit: 'cover',
              borderRadius: 4,
              border: '1px solid #f0f0f0',
            }}
          />
          <div>
            <Link
              to={`/product/${record.productId}`}
              style={{ fontWeight: 500, color: 'inherit' }}
            >
              {record.name}
            </Link>
            <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>
              Kho: {record.stock}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Đơn giá',
      dataIndex: 'price',
      key: 'price',
      width: 140,
      render: (price: number) => formatVnd(price),
    },
    {
      title: 'Số lượng',
      key: 'quantity',
      width: 130,
      render: (_: any, record: ICartItem) => (
        <InputNumber
          min={1}
          max={Math.min(10, Math.max(1, record.stock))}
          value={record.quantity}
          onChange={(val) =>
            dispatch(
              updateQuantity({
                productId: record.productId,
                quantity: val || 1,
              }),
            )
          }
        />
      ),
    },
    {
      title: 'Thành tiền',
      key: 'lineTotal',
      width: 150,
      render: (_: any, record: ICartItem) => (
        <strong style={{ color: '#f5222d' }}>
          {formatVnd(record.price * record.quantity)}
        </strong>
      ),
    },
    {
      title: '',
      key: 'action',
      width: 60,
      render: (_: any, record: ICartItem) => (
        <Popconfirm
          title="Xóa món này khỏi giỏ?"
          onConfirm={() => dispatch(removeFromCart(record.productId))}
          okText="Xóa"
          cancelText="Hủy"
        >
          <Button type="text" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    },
  ];

  return (
    <div className="client-container" style={{ padding: '24px 16px' }}>
      <h2 style={{ marginBottom: 20 }}>
        <ShoppingCartOutlined style={{ marginRight: 8 }} />
        Giỏ hàng ({totalQuantity} sản phẩm)
      </h2>

      {items.length === 0 ? (
        <div
          style={{
            background: '#ffffff',
            padding: '60px 20px',
            borderRadius: 8,
            textAlign: 'center',
          }}
        >
          <Empty description="Giỏ hàng của bạn đang trống">
            <Link to="/">
              <Button type="primary" icon={<ArrowLeftOutlined />}>
                Tiếp tục mua sắm
              </Button>
            </Link>
          </Empty>
        </div>
      ) : (
        <div className={styles.cartContainer}>
          {/* Items list */}
          <div className={styles.cartList}>
            <Table
              dataSource={items}
              columns={columns}
              rowKey="productId"
              pagination={false}
            />
          </div>

          {/* Cart summary */}
          <div className={styles.cartSummary}>
            <h3>Tóm tắt đơn hàng</h3>

            <div className={styles.summaryRow}>
              <span>Số lượng món:</span>
              <strong>{totalQuantity}</strong>
            </div>

            <div className={styles.summaryRow}>
              <span>Tạm tính:</span>
              <span>{formatVnd(totalAmount)}</span>
            </div>

            <div className={styles.totalRow}>
              <span>Tổng cộng:</span>
              <span>{formatVnd(totalAmount)}</span>
            </div>

            <Button
              type="primary"
              size="large"
              block
              style={{ marginTop: 24 }}
              onClick={handleCheckout}
            >
              Tiến hành đặt hàng
            </Button>

            <div style={{ textAlign: 'center', marginTop: 16 }}>
              <Link to="/" style={{ color: '#1677ff', fontSize: 13 }}>
                ← Tiếp tục mua sắm
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
