import React, { type ReactNode } from 'react';
import { Result } from 'antd';
import { useAppSelector } from '../../redux/hooks';

interface AccessProps {
  permission?: {
    method: string;
    apiPath: string;
    module?: string;
  };
  hideChildren?: boolean;
  children: ReactNode;
}

export const Access: React.FC<AccessProps> = ({
  permission,
  hideChildren = false,
  children,
}) => {
  const permissions = useAppSelector(
    (state) => state.account.user?.permissions ?? [],
  );

  let allow = false;
  if (!permission) {
    allow = true;
  } else {
    allow = permissions.some(
      (p) =>
        p.method.toUpperCase() === permission.method.toUpperCase() &&
        p.apiPath === permission.apiPath,
    );
  }

  if (allow) {
    return <>{children}</>;
  }

  if (hideChildren) {
    return null;
  }

  return (
    <Result
      status="403"
      title="403"
      subTitle="Bạn không có quyền truy cập chức năng này."
    />
  );
};

export default Access;
