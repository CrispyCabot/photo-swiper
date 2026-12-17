import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import '@chrisbridewell/agent-connect/styles.css';
import '@chrisbridewell/analytics/styles.css';
import '@chrisbridewell/auth/styles.css';
import './styles.css';
import { AuthProvider } from './auth/AuthProvider.js';
import { Analytics } from './components/Analytics.js';
import { BatchProvider } from './batch/BatchProvider.js';
import { Masthead } from './components/Masthead.js';
import { RequireAuth } from './components/RequireAuth.js';
import { SyncManager } from './offline/SyncManager.js';
import { BatchPage } from './routes/BatchPage.js';
import { DeleteAccount } from './routes/DeleteAccount.js';
import { GoogleConnected } from './routes/GoogleConnected.js';
import { Home } from './routes/Home.js';
import { SettingsPage } from './routes/SettingsPage.js';
import { SignInPage } from './routes/SignInPage.js';
import { SettingsProvider } from './settings/SettingsProvider.js';

const root = document.getElementById('root');
if (!root) throw new Error('#root not found');

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } });

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <SettingsProvider>
            <BatchProvider>
              <SyncManager />
              <Masthead />
              <Analytics />
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/sign-in" element={<SignInPage />} />
                <Route path="/delete-account" element={<DeleteAccount />} />
                <Route path="/google/connected" element={<GoogleConnected />} />
                <Route
                  path="/batch"
                  element={
                    <RequireAuth>
                      <BatchPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <RequireAuth>
                      <SettingsPage />
                    </RequireAuth>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BatchProvider>
          </SettingsProvider>
        </QueryClientProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
