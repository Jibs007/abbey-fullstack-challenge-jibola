import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { ApiError } from './api';
import { Gate, ME } from './auth';
import { AppLayout } from './components/AppLayout';
import './index.css';
import { AuthPage } from './pages/AuthPage';
import { ComingNextPage } from './pages/ComingNextPage';
import { LinkBankPage } from './pages/LinkBankPage';
import { OverviewPage } from './pages/OverviewPage';
import { ProfilePage } from './pages/ProfilePage';

const queryClient: QueryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
  queryCache: new QueryCache({
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) queryClient.setQueryData(ME, null);
    },
  }),
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<Gate allow="guest" />}>
            <Route path="/signup" element={<AuthPage key="signup" mode="signup" />} />
            <Route path="/login" element={<AuthPage key="login" mode="login" />} />
          </Route>
          <Route element={<Gate allow="profile" />}>
            <Route path="/onboarding/profile" element={<ProfilePage />} />
          </Route>
          <Route element={<Gate allow="bank" />}>
            <Route path="/onboarding/bank" element={<LinkBankPage />} />
          </Route>
          <Route element={<Gate allow="app" />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/accounts/:id" element={<ComingNextPage title="Transactions" />} />
              <Route path="/categories" element={<ComingNextPage title="Categories" />} />
              <Route path="/partners" element={<ComingNextPage title="Money partner" />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
