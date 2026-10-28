import React from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { ProLayout } from '@ant-design/pro-components';
import { Dropdown, message } from 'antd';
import {
  AppstoreOutlined,
  DashboardOutlined,
  HomeOutlined,
  KeyOutlined,
  LogoutOutlined,
  SafetyCertificateOutlined,
  ShoppingCartOutlined,
  ShoppingOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { callLogout } from '../config/api';
import { setLogout } from '../redux/slice/accountSlice';

interface AdminMenuItem {
  path: string;
  name: string;
  icon: React.ReactNode;
  module?: string;
}

const ALL_MENU_ITEMS: AdminMenuItem[] = [
  {
    path: '/admin',
    name: 'Tổng quan',
    icon: <DashboardOutlined />,
  },
  {
    path: '/admin/categories',
    name: 'Danh mục',
    icon: <AppstoreOutlined />,
    module: 'CATEGORIES',
  },
  {
    path: '/admin/products',
    name: 'Sản phẩm',
    icon: <ShoppingOutlined />,
    module: 'PRODUCTS',
  },
  {
    path: '/admin/orders',
    name: 'Đơn hàng',
    icon: <ShoppingCartOutlined />,
    module: 'ORDERS',
  },
  {
    path: '/admin/users',
    name: 'Người dùng',
    icon: <UserOutlined />,
    module: 'USERS',
  },
  {
    path: '/admin/roles',
    name: 'Vai trò',
    icon: <SafetyCertificateOutlined />,
    module: 'ROLES',
  },
  {
    path: '/admin/permissions',
    name: 'Quyền hạn',
    icon: <KeyOutlined />,
    module: 'PERMISSIONS',
  },
];

export const AdminLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.account.user);

  const handleLogout = async () => {
    try {
      await callLogout();
    } catch {
      // ignore network errors on logout
    } finally {
      dispatch(setLogout());
      message.success('Đăng xuất thành công');
      navigate('/login');
    }
  };

  const authorizedRoutes = ALL_MENU_ITEMS.filter((item) => {
    if (!item.module) return true;
    return user?.permissions?.some((p) => p.module === item.module);
  });

  return (
    <ProLayout
      title="MiniShop Admin"
      logo={<ShoppingCartOutlined style={{ fontSize: 24, color: '#1677ff' }} />}
      location={{
        pathname: location.pathname,
      }}
      route={{
        routes: authorizedRoutes,
      }}
      menuItemRender={(item, defaultDom) => (
        <Link to={item.path || '/admin'}>{defaultDom}</Link>
      )}
      avatarProps={{
        icon: <UserOutlined />,
        title: user?.name || 'Admin',
        size: 'small',
        render: (_props, dom) => {
          return (
            <Dropdown
              menu={{
                items: [
                  {
                    key: 'home',
                    icon: <HomeOutlined />,
                    label: <Link to="/">Về trang chủ</Link>,
                  },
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
                ],
              }}
              placement="bottomRight"
            >
              {dom}
            </Dropdown>
          );
        },
      }}
      layout="mix"
      splitMenus={false}
      fixSiderbar
    >
      <div style={{ minHeight: 'calc(100vh - 120px)' }}>
        <Outlet />
      </div>
    </ProLayout>
  );
};

export default AdminLayout;
