import { hasPermission } from './jwt-auth.guard';
import { IUser } from '../decorator/customize';

describe('hasPermission pure function', () => {
  const dummyUser: IUser = {
    id: 123,
    name: 'Test Customer',
    email: 'test@minishop.local',
    role: { id: 3, name: 'CUSTOMER' },
    permissions: [
      { method: 'POST', apiPath: '/api/v1/orders' },
      { method: 'GET', apiPath: '/api/v1/products' },
      { method: 'GET', apiPath: '/api/v1/products/:id' },
    ],
  };

  it('true khi method và apiPath khớp', () => {
    expect(hasPermission(dummyUser, 'POST', '/api/v1/orders')).toBe(true);
    expect(hasPermission(dummyUser, 'get', '/api/v1/products/:id')).toBe(true);
  });

  it('false khi method không khớp', () => {
    expect(hasPermission(dummyUser, 'DELETE', '/api/v1/orders')).toBe(false);
    expect(hasPermission(dummyUser, 'PATCH', '/api/v1/products/:id')).toBe(
      false,
    );
  });

  it('false khi path không khớp (/products/:id !== /products)', () => {
    expect(hasPermission(dummyUser, 'POST', '/api/v1/products')).toBe(false);
    expect(
      hasPermission(
        {
          ...dummyUser,
          permissions: [{ method: 'GET', apiPath: '/api/v1/products' }],
        },
        'GET',
        '/api/v1/products/:id',
      ),
    ).toBe(false);
  });

  it('false khi thiếu user hoặc permissions rỗng', () => {
    expect(hasPermission(null, 'GET', '/api/v1/products')).toBe(false);
    expect(hasPermission(undefined, 'GET', '/api/v1/products')).toBe(false);
    expect(
      hasPermission(
        { ...dummyUser, permissions: [] },
        'GET',
        '/api/v1/products',
      ),
    ).toBe(false);
  });
});
