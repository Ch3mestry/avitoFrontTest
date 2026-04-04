import { Layout as AntLayout, Typography } from 'antd';
import { Link, Outlet } from 'react-router-dom';

const { Header, Content } = AntLayout;

export default function Layout() {
  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Header
        style={{
          display: 'flex',
          alignItems: 'center',
          background: '#fff',
          borderBottom: '1px solid #f0f0f0',
          padding: '0 24px',
        }}
      >
        <Link to="/ads" style={{ textDecoration: 'none' }}>
          <Typography.Title level={4} style={{ margin: 0, color: '#00aaff' }}>
            Авито — Личный кабинет
          </Typography.Title>
        </Link>
      </Header>
      <Content style={{ padding: '24px', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        <Outlet />
      </Content>
    </AntLayout>
  );
}
