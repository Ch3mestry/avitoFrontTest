import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ConfigProvider } from 'antd';
import ruRU from 'antd/locale/ru_RU';
import Layout from './components/Layout';
import AdsList from './pages/AdsList/AdsList';
import AdView from './pages/AdView/AdView';
import AdEdit from './pages/AdEdit/AdEdit';
import AdNew from './pages/AdNew/AdNew';
import ErrorBoundary from './components/ErrorBoundary';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function withBoundary(node: React.ReactNode) {
  return <ErrorBoundary>{node}</ErrorBoundary>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ConfigProvider locale={ruRU}>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Navigate to="/ads" replace />} />
              <Route path="ads" element={withBoundary(<AdsList />)} />
              <Route path="ads/new" element={withBoundary(<AdNew />)} />
              <Route path="ads/:id" element={withBoundary(<AdView />)} />
              <Route path="ads/:id/edit" element={withBoundary(<AdEdit />)} />
              <Route path="*" element={<Navigate to="/ads" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ConfigProvider>
    </QueryClientProvider>
  );
}
