import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Button, Card, Divider, Form, Input, message } from 'antd';
import { LockOutlined, MailOutlined, ShoppingCartOutlined } from '@ant-design/icons';
import { callLogin } from '../../config/api';
import { useAppDispatch } from '../../redux/hooks';
import { setUserLoginInfo } from '../../redux/slice/accountSlice';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: { email: string; password: string }) => {
    setLoading(true);
    try {
      const res = await callLogin(values.email, values.password);
      if (res?.data) {
        dispatch(
          setUserLoginInfo({
            access_token: res.data.access_token,
            user: res.data.user,
          }),
        );
        message.success('Đăng nhập thành công!');

        const callback = searchParams.get('callback');
        if (callback && callback.startsWith('/') && !callback.startsWith('//')) {
          navigate(callback, { replace: true });
        } else if (res.data.user.role.name !== 'CUSTOMER') {
          navigate('/admin', { replace: true });
        } else {
          navigate('/', { replace: true });
        }
      }
    } catch (error: any) {
      message.error(error?.message || 'Đăng nhập thất bại, vui lòng thử lại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        backgroundColor: '#f0f2f5',
        padding: '20px',
      }}
    >
      <Card
        style={{
          width: '100%',
          maxWidth: 420,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
          borderRadius: 8,
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <Link
            to="/"
            style={{
              fontSize: 26,
              fontWeight: 'bold',
              color: '#1677ff',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <ShoppingCartOutlined /> MiniShop
          </Link>
          <div style={{ color: '#8c8c8c', marginTop: 8 }}>
            Đăng nhập để mua sắm và quản lý tài khoản
          </div>
        </div>

        <Form layout="vertical" onFinish={onFinish} autoComplete="off">
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: 'Vui lòng nhập email' },
              { type: 'email', message: 'Email không đúng định dạng' },
            ]}
          >
            <Input
              prefix={<MailOutlined style={{ color: '#bfbfbf' }} />}
              placeholder="admin@minishop.local"
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu' },
              { min: 6, message: 'Mật khẩu tối thiểu 6 ký tự' },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: '#bfbfbf' }} />}
              placeholder="Mật khẩu"
              size="large"
            />
          </Form.Item>

          <Form.Item style={{ marginTop: 24 }}>
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={loading}
            >
              Đăng nhập
            </Button>
          </Form.Item>
        </Form>

        <Divider style={{ margin: '16px 0' }} />

        <div style={{ textAlign: 'center', fontSize: 14 }}>
          Chưa có tài khoản?{' '}
          <Link to="/register" style={{ color: '#1677ff', fontWeight: 500 }}>
            Đăng ký ngay
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default Login;
