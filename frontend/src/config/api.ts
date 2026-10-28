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
