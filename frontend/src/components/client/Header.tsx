import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Avatar,
  Badge,
  Button,
  Dropdown,
  Input,
  type MenuProps,
  message,
  Space,
} from 'antd';
import {
  DownOutlined,
  LogoutOutlined,
  SearchOutlined,
  SettingOutlined,
  ShoppingOutlined,
  ShoppingCartOutlined,
  SolutionOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { callLogout } from '../../config/api';
import { setLogout } from '../../redux/slice/accountSlice';
import styles from './ClientComponents.module.scss';

export const Header: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { isAuthenticated, user } = useAppSelector((state) => state.account);
  const cartItems = useAppSelector((state) => state.cart.items);
  const [searchValue, setSearchValue] = useState('');

  const totalCartQuantity = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  const handleSearch = (value: string) => {
    const trimmed = value.trim();
    if (trimmed) {
      navigate(`/?name=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/');
    }
  };

  const handleLogout = async () => {
    try {
      await callLogout();
    } catch {
      // ignore logout network errors
    } finally {
      dispatch(setLogout());
      message.success('Đăng xuất thành công');
      navigate('/login');
    }
  };

  const menuItems: MenuProps['items'] = [
    {
      key: 'orders',
      icon: <ShoppingOutlined />,
      label: <Link to="/account/orders">Đơn hàng của tôi</Link>,
    },
    {
      key: 'addresses',
      icon: <SolutionOutlined />,
      label: <Link to="/account/addresses">Sổ địa chỉ</Link>,
    },
    ...(user.role.name !== 'CUSTOMER'
      ? [
          {
            key: 'admin',
            icon: <SettingOutlined />,
            label: <Link to="/admin">Trang quản trị</Link>,
          },
        ]
      : []),
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      danger: true,
      label: 'Đăng xuất',
      onClick: handleLogout,
    },
  ];

  return (
    <header className={styles.headerWrapper}>
      <div className={`client-container ${styles.headerContainer}`}>
        <Link to="/" className={styles.logo}>
          <ShoppingCartOutlined style={{ fontSize: 28 }} />
          <span>MiniShop</span>
        </Link>

        <div className={styles.searchBar}>
          <Input
            placeholder="Tìm kiếm sản phẩm..."
            prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            onPressEnter={(e) =>
              handleSearch((e.target as HTMLInputElement).value)
            }
            allowClear
          />
        </div>

        <div className={styles.headerActions}>
          <Link to="/cart" className={styles.cartButton}>
            <Badge count={totalCartQuantity} size="small" showZero={false}>
              <ShoppingCartOutlined style={{ fontSize: 24 }} />
            </Badge>
          </Link>

          {isAuthenticated ? (
            <Dropdown menu={{ items: menuItems }} placement="bottomRight">
              <div className={styles.userMenu}>
                <Avatar icon={<UserOutlined />} style={{ backgroundColor: '#1677ff' }} />
                <span>{user.name}</span>
                <DownOutlined style={{ fontSize: 10, color: '#8c8c8c' }} />
              </div>
            </Dropdown>
          ) : (
            <Space>
              <Link to="/login">
                <Button type="default">Đăng nhập</Button>
              </Link>
              <Link to="/register">
                <Button type="primary">Đăng ký</Button>
              </Link>
            </Space>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
