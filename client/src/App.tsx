import { ConfigProvider } from 'antd';
import ruRU from 'antd/locale/ru_RU';

export default function App() {
  return (
    <ConfigProvider locale={ruRU}>
      <div style={{ padding: 24, textAlign: 'center' }}>
        <h1>Авито — Личный кабинет</h1>
        <p>Приложение в разработке</p>
      </div>
    </ConfigProvider>
  );
}
