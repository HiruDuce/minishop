import axios from './axios-customize';

// Auth
export const callLogin = (
  email: string,
  password: string,
): Promise<IBackendRes<ILoginRes>> => {
  return axios.post('/auth/login', { email, password });
};

export const callRegister = (data: {
  name: string;
  email: string;
  password: string;
}): Promise<IBackendRes<IUser>> => {
  return axios.post('/auth/register', data);
};

export const callLogout = (): Promise<IBackendRes<any>> => {
  return axios.post('/auth/logout');
};

// Permissions
export const callFetchPermissions = (
  params?: any,
): Promise<IBackendRes<IModelPaginate<IPermission>>> => {
  return axios.get('/permissions', { params });
};

export const callCreatePermission = (
  data: any,
): Promise<IBackendRes<IPermission>> => {
  return axios.post('/permissions', data);
};

export const callUpdatePermission = (
  id: number,
  data: any,
): Promise<IBackendRes<IPermission>> => {
  return axios.patch(`/permissions/${id}`, data);
};

export const callDeletePermission = (
  id: number,
): Promise<IBackendRes<any>> => {
  return axios.delete(`/permissions/${id}`);
};

// Roles
export const callFetchRoles = (
  params?: any,
): Promise<IBackendRes<IModelPaginate<IRole>>> => {
  return axios.get('/roles', { params });
};

export const callFetchRoleById = (id: number): Promise<IBackendRes<IRole>> => {
  return axios.get(`/roles/${id}`);
};

export const callCreateRole = (data: any): Promise<IBackendRes<IRole>> => {
  return axios.post('/roles', data);
};

export const callUpdateRole = (
  id: number,
  data: any,
): Promise<IBackendRes<IRole>> => {
  return axios.patch(`/roles/${id}`, data);
};

export const callDeleteRole = (id: number): Promise<IBackendRes<any>> => {
  return axios.delete(`/roles/${id}`);
};

// Users
export const callFetchUsers = (
  params?: any,
): Promise<IBackendRes<IModelPaginate<IUser>>> => {
  return axios.get('/users', { params });
};

export const callCreateUser = (data: any): Promise<IBackendRes<IUser>> => {
  return axios.post('/users', data);
};

export const callUpdateUser = (
  id: number,
  data: any,
): Promise<IBackendRes<IUser>> => {
  return axios.patch(`/users/${id}`, data);
};

// Categories
export const callFetchCategories = (): Promise<IBackendRes<ICategory[]>> => {
  return axios.get('/categories');
};

export const callCreateCategory = (data: {
  name: string;
}): Promise<IBackendRes<ICategory>> => {
  return axios.post('/categories', data);
};

export const callUpdateCategory = (
  id: number,
  data: { name: string },
): Promise<IBackendRes<ICategory>> => {
  return axios.patch(`/categories/${id}`, data);
};

export const callDeleteCategory = (id: number): Promise<IBackendRes<any>> => {
  return axios.delete(`/categories/${id}`);
};

// Products (public & manage)
export const callFetchProducts = (
  params?: any,
): Promise<IBackendRes<IModelPaginate<IProduct>>> => {
  return axios.get('/products', { params });
};

export const callFetchProductById = (
  id: number,
): Promise<IBackendRes<IProduct>> => {
  return axios.get(`/products/${id}`);
};

export const callFetchProductsManage = (
  params?: any,
): Promise<IBackendRes<IModelPaginate<IProduct>>> => {
  return axios.get('/products/manage', { params });
};

export const callCreateProduct = (data: any): Promise<IBackendRes<IProduct>> => {
  return axios.post('/products', data);
};

export const callUpdateProduct = (
  id: number,
  data: any,
): Promise<IBackendRes<IProduct>> => {
  return axios.patch(`/products/${id}`, data);
};

export const callDeleteProduct = (id: number): Promise<IBackendRes<any>> => {
  return axios.delete(`/products/${id}`);
};

// Orders (manage)
export const callFetchOrders = (
  params?: any,
): Promise<IBackendRes<IModelPaginate<IOrder>>> => {
  return axios.get('/orders', { params });
};

export const callFetchOrderById = (id: number): Promise<IBackendRes<IOrder>> => {
  return axios.get(`/orders/${id}`);
};

export const callUpdateOrderStatus = (
  id: number,
  status: string,
  note?: string,
): Promise<IBackendRes<IOrder>> => {
  return axios.patch(`/orders/${id}/status`, { status, note });
};

// Files
export const callUploadFile = (
  file: File,
  folder: string,
): Promise<IBackendRes<{ url: string }>> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', folder);
  return axios.post('/files/upload', formData);
};
