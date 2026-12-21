import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { Toaster } from 'sonner';
import { ApiError } from './api';
import { Gate, ME } from './auth';
import { AppLayout } from './components/AppLayout';
import './index.css';
import { AuthPage } from './pages/AuthPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { AddBankPage, OnboardingBankPage } from './pages/LinkBankPage';
import { OverviewPage } from './pages/OverviewPage';
import { PartnersPage } from './pages/PartnersPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { TransactionsPage } from './pages/TransactionsPage';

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
            <Route path="/onboarding/bank" element={<OnboardingBankPage />} />
          </Route>
          <Route element={<Gate allow="app" />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/accounts/:id" element={<TransactionsPage />} />
              <Route path="/link-bank" element={<AddBankPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/partners" element={<PartnersPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster
        position="bottom-right"
        mobileOffset={{ bottom: 88 }}
        toastOptions={{ style: { background: 'var(--color-card)', color: 'var(--color-paper)', borderColor: 'var(--color-edge)' } }}
      />
    </QueryClientProvider>
  </StrictMode>,
);
