import React, { type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { Result, Spin } from 'antd';
import { useAppSelector } from '../../redux/hooks';

interface ProtectedRouteProps {
  children: ReactNode;
  admin?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  admin,
}) => {
  const { isLoading, isAuthenticated, user } = useAppSelector(
    (state) => state.account,
  );
  const location = useLocation();

  if (isLoading) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '60vh',
        }}
      >
        <Spin size="large" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={`/login?callback=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }

  if (admin && user.role.name === 'CUSTOMER') {
    return (
      <Result
        status="403"
        title="403"
        subTitle="Xin lỗi, bạn không có quyền truy cập trang quản trị này."
      />
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;
