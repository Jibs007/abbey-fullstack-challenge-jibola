import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { Gate } from './auth';
import './index.css';
import { AuthPage } from './pages/AuthPage';
import { HomePage } from './pages/HomePage';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<Gate allow="guest" />}>
            <Route path="/signup" element={<AuthPage key="signup" mode="signup" />} />
            <Route path="/login" element={<AuthPage key="login" mode="login" />} />
          </Route>
          <Route element={<Gate allow="user" />}>
            <Route path="/" element={<HomePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
