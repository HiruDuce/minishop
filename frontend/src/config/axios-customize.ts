import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { Mutex } from 'async-mutex';
import { setLogout, setUserLoginInfo } from '../redux/slice/accountSlice';
import type { store as appStore } from '../redux/store';

let reduxStore: typeof appStore | null = null;
export const injectStore = (store: typeof appStore) => {
  reduxStore = store;
};

const mutex = new Mutex();

const instance = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
});

export const refreshToken = async (
  previousToken?: string,
): Promise<string | null> => {
  return mutex.runExclusive(async () => {
    const currentToken = reduxStore?.getState().account.accessToken;
    if (currentToken && previousToken && currentToken !== previousToken) {
      return currentToken;
    }

    try {
      const res = await instance.get<any, IBackendRes<ILoginRes>>(
        '/auth/refresh',
        {
          headers: { 'x-no-retry': 'true' },
        },
      );

      if (res?.data?.access_token) {
        const { access_token, user } = res.data;
        reduxStore?.dispatch(setUserLoginInfo({ access_token, user }));
        return access_token;
      }

      reduxStore?.dispatch(setLogout());
      return null;
    } catch {
      reduxStore?.dispatch(setLogout());
      return null;
    }
  });
};

instance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = reduxStore?.getState().account.accessToken;
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

instance.interceptors.response.use(
  (response) => {
    return response.data;
  },
  async (error: AxiosError) => {
    const originalConfig = error.config as InternalAxiosRequestConfig & {
      headers: Record<string, string>;
    };

    if (
      error.response?.status === 401 &&
      originalConfig &&
      !originalConfig.headers['x-no-retry'] &&
      !originalConfig.url?.includes('/auth/login') &&
      !originalConfig.url?.includes('/auth/refresh')
    ) {
      originalConfig.headers['x-no-retry'] = 'true';
      const previousToken = reduxStore?.getState().account.accessToken;
      const newToken = await refreshToken(previousToken);

      if (newToken) {
        originalConfig.headers.Authorization = `Bearer ${newToken}`;
        return instance(originalConfig);
      }

      return Promise.reject(error.response?.data || error);
    }

    return Promise.reject(error.response?.data || error);
  },
);

export default instance;
