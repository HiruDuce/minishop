type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface SeedPermission {
  name: string;
  method: Method;
  apiPath: string;
  module: string;
  seedRoles: 'STAFF'[];
}

const P = '/api/v1';
const p = (
  module: string,
  method: Method,
  path: string,
  name: string,
  staff = false,
): SeedPermission => ({
  name,
  method,
  apiPath: P + path,
  module,
  seedRoles: staff ? ['STAFF'] : [],
});

export const INIT_PERMISSIONS: SeedPermission[] = [
  p('PERMISSIONS', 'GET', '/permissions', 'Danh sách quyền'),
  p('PERMISSIONS', 'GET', '/permissions/:id', 'Chi tiết quyền'),
  p('PERMISSIONS', 'POST', '/permissions', 'Tạo quyền'),
  p('PERMISSIONS', 'PATCH', '/permissions/:id', 'Sửa quyền'),
  p('PERMISSIONS', 'DELETE', '/permissions/:id', 'Xóa quyền'),
  p('ROLES', 'GET', '/roles', 'Danh sách vai trò'),
  p('ROLES', 'GET', '/roles/:id', 'Chi tiết vai trò'),
  p('ROLES', 'POST', '/roles', 'Tạo vai trò'),
  p('ROLES', 'PATCH', '/roles/:id', 'Sửa vai trò'),
  p('ROLES', 'DELETE', '/roles/:id', 'Xóa vai trò'),
  p('USERS', 'GET', '/users', 'Danh sách người dùng'),
  p('USERS', 'GET', '/users/:id', 'Chi tiết người dùng'),
  p('USERS', 'POST', '/users', 'Tạo người dùng'),
  p('USERS', 'PATCH', '/users/:id', 'Sửa người dùng'),
  p('CATEGORIES', 'POST', '/categories', 'Tạo danh mục', true),
  p('CATEGORIES', 'PATCH', '/categories/:id', 'Sửa danh mục', true),
  p('CATEGORIES', 'DELETE', '/categories/:id', 'Xóa danh mục', true),
  p(
    'PRODUCTS',
    'GET',
    '/products/manage',
    'Danh sách sản phẩm (quản trị)',
    true,
  ),
  p('PRODUCTS', 'POST', '/products', 'Tạo sản phẩm', true),
  p('PRODUCTS', 'PATCH', '/products/:id', 'Sửa sản phẩm', true),
  p('PRODUCTS', 'DELETE', '/products/:id', 'Xóa sản phẩm', true),
  p('FILES', 'POST', '/files/upload', 'Upload ảnh', true),
  p('ORDERS', 'GET', '/orders', 'Danh sách đơn hàng', true),
  p('ORDERS', 'GET', '/orders/:id', 'Chi tiết đơn hàng', true),
  p('ORDERS', 'PATCH', '/orders/:id/status', 'Đổi trạng thái đơn', true),
];

export const INIT_CATEGORIES = ['Áo', 'Quần', 'Giày', 'Phụ kiện'];

const img = (name: string) =>
  `https://placehold.co/600x600?text=${name.replace(/ /g, '+')}`;
const prod = (
  name: string,
  categoryName: string,
  price: number,
  stock: number,
) => ({
  name,
  categoryName,
  price,
  stock,
  imageUrl: img(name),
  description: `<p><strong>${name}</strong> - chất liệu thoáng mát, bền đẹp.</p>`,
});

export const INIT_PRODUCTS = [
  prod('Áo thun basic', 'Áo', 150000, 50),
  prod('Áo sơ mi trắng', 'Áo', 320000, 30),
  prod('Áo khoác gió', 'Áo', 450000, 20),
  prod('Quần jeans slim', 'Quần', 520000, 25),
  prod('Quần short kaki', 'Quần', 250000, 40),
  prod('Quần jogger', 'Quần', 280000, 35),
  prod('Giày sneaker trắng', 'Giày', 890000, 15),
  prod('Giày chạy bộ', 'Giày', 1250000, 10),
  prod('Dép quai ngang', 'Giày', 190000, 45),
  prod('Mũ lưỡi trai', 'Phụ kiện', 120000, 50),
  prod('Thắt lưng da', 'Phụ kiện', 350000, 12),
  prod('Giày limited edition', 'Giày', 2500000, 1), // stock 1: demo tranh mua
];
