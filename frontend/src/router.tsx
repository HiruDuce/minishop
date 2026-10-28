import { createBrowserRouter, Link } from 'react-router';
import { Button, Result } from 'antd';
import { ProtectedRoute } from './components/share/ProtectedRoute';
import { ClientLayout } from './layouts/ClientLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { PermissionPage } from './pages/admin/Permission';
import { RolePage } from './pages/admin/Role';
import { UserPage } from './pages/admin/User';
import { CategoryPage } from './pages/admin/Category';
import { ProductPage } from './pages/admin/Product';
import { OrderPage } from './pages/admin/Order';
import { Home } from './pages/client/Home';
import { ProductDetail } from './pages/client/ProductDetail';
import { Cart } from './pages/client/Cart';

const Placeholder = ({ title }: { title: string }) => (
  <div style={{ padding: 24, textAlign: 'center' }}>
    <h2>{title}</h2>
    <p>Đang xây dựng</p>
  </div>
);

export const router = createBrowserRouter([
  {
    path: '/',
    element: <ClientLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'product/:id', element: <ProductDetail /> },
      { path: 'cart', element: <Cart /> },
      {
        path: 'checkout',
        element: (
          <ProtectedRoute>
            <Placeholder title="Thanh toán" />
          </ProtectedRoute>
        ),
      },
      {
        path: 'account/orders',
        element: (
          <ProtectedRoute>
            <Placeholder title="Đơn hàng của tôi" />
          </ProtectedRoute>
        ),
      },
      {
        path: 'account/orders/:id',
        element: (
          <ProtectedRoute>
            <Placeholder title="Chi tiết đơn hàng" />
          </ProtectedRoute>
        ),
      },
      {
        path: 'account/addresses',
        element: (
          <ProtectedRoute>
            <Placeholder title="Sổ địa chỉ" />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/register',
    element: <Register />,
  },
  {
    path: '/admin',
    element: (
      <ProtectedRoute admin>
        <AdminLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Placeholder title="Tổng quan quản trị" /> },
      { path: 'categories', element: <CategoryPage /> },
      { path: 'products', element: <ProductPage /> },
      { path: 'orders', element: <OrderPage /> },
      { path: 'users', element: <UserPage /> },
      { path: 'roles', element: <RolePage /> },
      { path: 'permissions', element: <PermissionPage /> },
    ],
  },
  {
    path: '*',
    element: (
      <Result
        status="404"
        title="404"
        subTitle="Xin lỗi, trang bạn tìm kiếm không tồn tại."
        extra={
          <Link to="/">
            <Button type="primary">Về trang chủ</Button>
          </Link>
        }
      />
    ),
  },
]);

export default router;
