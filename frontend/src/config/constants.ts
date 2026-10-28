// Sửa cùng lúc với backend/src/databases/seed-data.ts
export const ALL_PERMISSIONS = {
  PERMISSIONS: {
    GET_PAGINATE: { method: 'GET', apiPath: '/api/v1/permissions', module: 'PERMISSIONS' },
    GET_BY_ID: { method: 'GET', apiPath: '/api/v1/permissions/:id', module: 'PERMISSIONS' },
    CREATE: { method: 'POST', apiPath: '/api/v1/permissions', module: 'PERMISSIONS' },
    UPDATE: { method: 'PATCH', apiPath: '/api/v1/permissions/:id', module: 'PERMISSIONS' },
    DELETE: { method: 'DELETE', apiPath: '/api/v1/permissions/:id', module: 'PERMISSIONS' },
  },
  ROLES: {
    GET_PAGINATE: { method: 'GET', apiPath: '/api/v1/roles', module: 'ROLES' },
    GET_BY_ID: { method: 'GET', apiPath: '/api/v1/roles/:id', module: 'ROLES' },
    CREATE: { method: 'POST', apiPath: '/api/v1/roles', module: 'ROLES' },
    UPDATE: { method: 'PATCH', apiPath: '/api/v1/roles/:id', module: 'ROLES' },
    DELETE: { method: 'DELETE', apiPath: '/api/v1/roles/:id', module: 'ROLES' },
  },
  USERS: {
    GET_PAGINATE: { method: 'GET', apiPath: '/api/v1/users', module: 'USERS' },
    GET_BY_ID: { method: 'GET', apiPath: '/api/v1/users/:id', module: 'USERS' },
    CREATE: { method: 'POST', apiPath: '/api/v1/users', module: 'USERS' },
    UPDATE: { method: 'PATCH', apiPath: '/api/v1/users/:id', module: 'USERS' },
  },
  CATEGORIES: {
    CREATE: { method: 'POST', apiPath: '/api/v1/categories', module: 'CATEGORIES' },
    UPDATE: { method: 'PATCH', apiPath: '/api/v1/categories/:id', module: 'CATEGORIES' },
    DELETE: { method: 'DELETE', apiPath: '/api/v1/categories/:id', module: 'CATEGORIES' },
  },
  PRODUCTS: {
    GET_MANAGE: { method: 'GET', apiPath: '/api/v1/products/manage', module: 'PRODUCTS' },
    CREATE: { method: 'POST', apiPath: '/api/v1/products', module: 'PRODUCTS' },
    UPDATE: { method: 'PATCH', apiPath: '/api/v1/products/:id', module: 'PRODUCTS' },
    DELETE: { method: 'DELETE', apiPath: '/api/v1/products/:id', module: 'PRODUCTS' },
  },
  FILES: {
    UPLOAD: { method: 'POST', apiPath: '/api/v1/files/upload', module: 'FILES' },
  },
  ORDERS: {
    GET_PAGINATE: { method: 'GET', apiPath: '/api/v1/orders', module: 'ORDERS' },
    GET_BY_ID: { method: 'GET', apiPath: '/api/v1/orders/:id', module: 'ORDERS' },
    UPDATE_STATUS: { method: 'PATCH', apiPath: '/api/v1/orders/:id/status', module: 'ORDERS' },
  },
} as const;

export const ORDER_STATUS: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Chờ thanh toán', color: 'orange' },
  PAID: { label: 'Đã thanh toán', color: 'blue' },
  SHIPPING: { label: 'Đang giao', color: 'cyan' },
  DELIVERED: { label: 'Đã giao', color: 'green' },
  CANCELLED: { label: 'Đã hủy', color: 'red' },
};

export const formatVnd = (n: number) => n.toLocaleString('vi-VN') + ' đ';
