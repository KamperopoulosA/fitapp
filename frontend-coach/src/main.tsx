import { StrictMode, useEffect, useMemo } from 'react';
import { Capacitor } from '@capacitor/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { router } from './app/router';
import { AuthGate } from './shared/auth/AuthGate';
import { AuthProvider, useAuth } from './shared/auth/AuthProvider';
import './styles.css';
import { cancelTrainingReminders } from './features/strength/reminders';
import { accountStorage } from './shared/offline/accountScope';

// Offline-capable API functions must run to reach their local persistence paths.
function Workspace() {
  const { user } = useAuth();
  useEffect(() => { document.documentElement.dataset.theme = accountStorage.getItem('theme') ?? 'light'; }, [user?.id]);
  useEffect(() => {
    const cancel = () => { void cancelTrainingReminders().catch(() => undefined); };
    if (import.meta.env.VITE_ENGAGEMENT_ENABLED !== 'true') cancel();
    window.addEventListener('density-account-locked', cancel);
    return () => window.removeEventListener('density-account-locked', cancel);
  }, []);
  const queryClient = useMemo(() => new QueryClient({ defaultOptions: {
  queries: { networkMode: 'always', retry: false },
  mutations: { networkMode: 'always' },
  } }), [user?.id]);
  return <QueryClientProvider client={queryClient}><AuthGate><RouterProvider router={router} /></AuthGate></QueryClientProvider>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider><Workspace /></AuthProvider>
  </StrictMode>,
);

if ('serviceWorker' in navigator && Capacitor.isNativePlatform()) {
  void navigator.serviceWorker.getRegistrations().then(registrations => Promise.all(registrations.filter(r => r.active?.scriptURL.endsWith('/sw.js')).map(r => r.unregister())));
}
if ('serviceWorker' in navigator && import.meta.env.PROD && !Capacitor.isNativePlatform()) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js');
  });
}
