interface IBackendRes<T> {
  statusCode: number;
  message: string | string[];
  data?: T;
  error?: string;
}

interface IModelPaginate<T> {
  meta: {
    current: number;
    pageSize: number;
    pages: number;
    total: number;
  };
  result: T[];
}

interface IAccount {
  id: number;
  name: string;
  email: string;
  role: {
    id: number;
    name: string;
  };
  permissions: {
    id?: number;
    name?: string;
    method: string;
    apiPath: string;
    module: string;
  }[];
}

interface ILoginRes {
  access_token: string;
  user: IAccount;
}

interface IPermission {
  id: number;
  name: string;
  apiPath: string;
  method: string;
  module: string;
  createdAt?: string;
  updatedAt?: string;
}

interface IRole {
  id: number;
  name: string;
  description?: string;
  isActive: boolean;
  permissions?: IPermission[];
  createdAt?: string;
  updatedAt?: string;
}

interface IUser {
  id: number;
  name: string;
  email: string;
  isActive: boolean;
  roleId: number;
  role?: {
    id: number;
    name: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

interface ICategory {
  id: number;
  name: string;
  createdAt?: string;
  updatedAt?: string;
}

interface IProduct {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
  isActive: boolean;
  categoryId: number;
  category?: {
    id: number;
    name: string;
  };
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

interface IAddress {
  id: number;
  userId: number;
  receiverName: string;
  phone: string;
  line: string;
  city: string;
  createdAt?: string;
  updatedAt?: string;
}

interface IOrderItem {
  id: number;
  orderId: number;
  productId: number;
  productName: string;
  unitPrice: number;
  quantity: number;
}

interface IOrderHistory {
  id: number;
  orderId: number;
  fromStatus: string | null;
  toStatus: string;
  changedBy: string | null;
  note?: string | null;
  createdAt: string;
}

interface IOrder {
  id: number;
  userId: number;
  status: 'PENDING' | 'PAID' | 'SHIPPING' | 'DELIVERED' | 'CANCELLED';
  totalAmount: number;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  expiresAt: string;
  paidAt?: string | null;
  createdAt: string;
  updatedAt: string;
  items?: IOrderItem[];
  history?: IOrderHistory[];
  user?: {
    id: number;
    name: string;
    email: string;
  };
  allowedNext?: string[];
  _count?: {
    items: number;
  };
}
