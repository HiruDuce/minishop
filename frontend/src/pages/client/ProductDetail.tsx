import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Breadcrumb, Button, InputNumber, message, Result, Space, Spin, Tag } from 'antd';
import { ShoppingCartOutlined, ThunderboltOutlined } from '@ant-design/icons';
import DOMPurify from 'dompurify';
import { callFetchProductById } from '../../config/api';
import { formatVnd } from '../../config/constants';
import { useAppDispatch } from '../../redux/hooks';
import { addToCart } from '../../redux/slice/cartSlice';
import styles from './ClientPages.module.scss';

export const ProductDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [product, setProduct] = useState<IProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const fetchDetail = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const res = await callFetchProductById(Number(id));
        if (res?.data) {
          setProduct(res.data);
          setQuantity(res.data.stock > 0 ? 1 : 0);
        } else {
          setProduct(null);
        }
      } catch {
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [id]);

  if (loading) {
    return (
      <div className="client-container" style={{ textAlign: 'center', padding: '100px 0' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="client-container" style={{ padding: '60px 0' }}>
        <Result
          status="404"
          title="Không tìm thấy sản phẩm"
          subTitle="Sản phẩm bạn đang xem không tồn tại hoặc đã ngừng kinh doanh."
          extra={
            <Link to="/">
              <Button type="primary">Xem các sản phẩm khác</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const isOutOfStock = product.stock <= 0;
  const maxBuyQuantity = Math.min(10, Math.max(1, product.stock));

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    dispatch(
      addToCart({
        productId: product.id,
        name: product.name,
        price: product.price,
        imageUrl: product.imageUrl,
        stock: product.stock,
        quantity,
      }),
    );
    message.success('Đã thêm sản phẩm vào giỏ hàng');
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    dispatch(
      addToCart({
        productId: product.id,
        name: product.name,
        price: product.price,
        imageUrl: product.imageUrl,
        stock: product.stock,
        quantity,
      }),
    );
    navigate('/cart');
  };

  const sanitizedDescription = DOMPurify.sanitize(product.description || '');

  return (
    <div className="client-container">
      <Breadcrumb
        style={{ margin: '16px 0 8px' }}
        items={[
          { title: <Link to="/">Trang chủ</Link> },
          ...(product.category
            ? [
                {
                  title: (
                    <Link to={`/?categoryId=${product.category.id}`}>
                      {product.category.name}
                    </Link>
                  ),
                },
              ]
            : []),
          { title: product.name },
        ]}
      />

      <div className={styles.detailContainer}>
        <div className={styles.detailRow}>
          {/* Left: Product image */}
          <div className={styles.imageCol}>
            <img src={product.imageUrl} alt={product.name} />
          </div>

          {/* Right: Product info */}
          <div className={styles.infoCol}>
            {product.category?.name && (
              <Tag color="blue" style={{ marginBottom: 8 }}>
                {product.category.name}
              </Tag>
            )}

            <h1>{product.name}</h1>

            <div className={styles.price}>{formatVnd(product.price)}</div>

            <div className={styles.stockStatus}>
              {isOutOfStock ? (
                <Tag color="red" style={{ fontSize: 13, padding: '4px 8px' }}>
                  Hết hàng
                </Tag>
              ) : (
                <Tag color="green" style={{ fontSize: 13, padding: '4px 8px' }}>
                  Còn {product.stock} sản phẩm
                </Tag>
              )}
            </div>

            <div className={styles.quantitySection}>
              <span style={{ color: '#595959' }}>Số lượng:</span>
              <InputNumber
                min={1}
                max={maxBuyQuantity}
                value={quantity}
                onChange={(val) => setQuantity(val || 1)}
                disabled={isOutOfStock}
              />
              <span style={{ fontSize: 12, color: '#8c8c8c' }}>
                (Tối đa {maxBuyQuantity} cái mỗi lần đặt)
              </span>
            </div>

            <div className={styles.actionButtons}>
              <Button
                type="default"
                size="large"
                icon={<ShoppingCartOutlined />}
                onClick={handleAddToCart}
                disabled={isOutOfStock}
              >
                Thêm vào giỏ
              </Button>

              <Button
                type="primary"
                size="large"
                icon={<ThunderboltOutlined />}
                onClick={handleBuyNow}
                disabled={isOutOfStock}
              >
                Mua ngay
              </Button>
            </div>
          </div>
        </div>

        {/* Description section with DOMPurify */}
        <div className={styles.descriptionSection}>
          <h3>Mô tả sản phẩm</h3>
          <div
            className={styles.htmlContent}
            dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
          />
        </div>
      </div>
    </div>
  );
};
