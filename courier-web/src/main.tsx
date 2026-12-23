import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import 'leaflet/dist/leaflet.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from '../../store-web/src/components/toaster';
import { completeSignIn } from '../../store-web/src/features/session';
import '../../admin-web/src/base.css';
import '../../admin-web/src/admin.css';
import './courier.css';
import { App } from './app';

if (window.location.pathname === '/callback') {
  await completeSignIn(window.location.search).catch(() => false);
  window.history.replaceState(null, '', '/');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <Toaster />
  </StrictMode>,
);
