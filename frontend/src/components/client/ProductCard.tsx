import React from 'react';
import { useNavigate } from 'react-router';
import { Tag } from 'antd';
import { formatVnd } from '../../config/constants';
import styles from './ClientComponents.module.scss';

interface ProductCardProps {
  product: IProduct;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const navigate = useNavigate();

  const handleNavigate = () => {
    navigate(`/product/${product.id}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleNavigate();
    }
  };

  return (
    <div
      className={styles.productCard}
      role="button"
      tabIndex={0}
      onClick={handleNavigate}
      onKeyDown={handleKeyDown}
      aria-label={`Xem chi tiết sản phẩm ${product.name}`}
    >
      <div className={styles.imageWrapper}>
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
        />
        {product.stock === 0 && (
          <div className={styles.outOfStockBadge}>
            <Tag color="red">Hết hàng</Tag>
          </div>
        )}
      </div>

      <div className={styles.cardBody}>
        {product.category?.name && (
          <div className={styles.categoryName}>{product.category.name}</div>
        )}
        <div className={styles.productName} title={product.name}>
          {product.name}
        </div>
        <div className={styles.price}>{formatVnd(product.price)}</div>
      </div>
    </div>
  );
};
