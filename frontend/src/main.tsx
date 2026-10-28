import '@ant-design/v5-patch-for-react-19';
import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import { ProConfigProvider, viVNIntl } from '@ant-design/pro-components';
import { RouterProvider } from 'react-router';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/vi';

import { store } from './redux/store';
import { injectStore, refreshToken } from './config/axios-customize';
import { router } from './router';
import './styles/global.scss';

dayjs.extend(relativeTime);
dayjs.locale('vi');

injectStore(store);

const App = () => {
  useEffect(() => {
    refreshToken();
  }, []);

  return <RouterProvider router={router} />;
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Provider store={store}>
      <ConfigProvider
        locale={viVN}
        theme={{
          token: {
            colorPrimary: '#1677ff',
            borderRadius: 8,
          },
        }}
      >
        <ProConfigProvider intl={viVNIntl}>
          <App />
        </ProConfigProvider>
      </ConfigProvider>
    </Provider>
  </React.StrictMode>,
);
