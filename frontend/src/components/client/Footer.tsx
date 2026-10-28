import React from 'react';
import styles from './ClientComponents.module.scss';

export const Footer: React.FC = () => {
  return (
    <footer className={styles.footerWrapper}>
      <div className={`client-container ${styles.footerContent}`}>
        <div className={styles.footerCol}>
          <h4>MiniShop</h4>
          <p>Nền tảng mua sắm thời trang trực tuyến an toàn, tin cậy.</p>
          <p>Hotline: 1900 xxxx (8:00 - 21:00 hàng ngày)</p>
          <p>Email: support@minishop.local</p>
        </div>

        <div className={styles.footerCol}>
          <h4>Chăm sóc khách hàng</h4>
          <p>Hướng dẫn mua hàng</p>
          <p>Chính sách vận chuyển & giao nhận</p>
          <p>Chính sách đổi trả hàng hóa</p>
          <p>Hình thức thanh toán</p>
        </div>

        <div className={styles.footerCol}>
          <h4>Về chúng tôi</h4>
          <p>Giới thiệu MiniShop</p>
          <p>Tuyển dụng</p>
          <p>Chính sách bảo mật</p>
          <p>Điều khoản sử dụng</p>
        </div>
      </div>

      <div className={`client-container ${styles.footerBottom}`}>
        © {new Date().getFullYear()} MiniShop. All rights reserved.
      </div>
    </footer>
  );
};

export default Footer;
