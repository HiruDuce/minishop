import React from 'react';
import { Outlet } from 'react-router';
import { Header } from '../components/client/Header';
import { Footer } from '../components/client/Footer';

export const ClientLayout: React.FC = () => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Header />
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default ClientLayout;
