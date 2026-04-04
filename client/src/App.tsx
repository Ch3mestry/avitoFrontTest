import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ConfigProvider } from 'antd';
import ruRU from 'antd/locale/ru_RU';
import Layout from './components/Layout';
import AdsList from './pages/AdsList/AdsList';
import AdView from './pages/AdView/AdView';
import AdEdit from './pages/AdEdit/AdEdit';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ConfigProvider locale={ruRU}>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Navigate to="/ads" replace />} />
              <Route path="ads" element={<AdsList />} />
              <Route path="ads/:id" element={<AdView />} />
              <Route path="ads/:id/edit" element={<AdEdit />} />
              <Route path="*" element={<Navigate to="/ads" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ConfigProvider>
    </QueryClientProvider>
  );
}
