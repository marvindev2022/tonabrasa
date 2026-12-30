import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app';
import { Toaster } from './components/toaster';
import { accountLink, AccountSection, cartLink } from './features/account-modal';
import { readLines } from './features/cart-lines';
import { completeSignIn } from './features/session';
import './styles.css';

const finishSignIn = async (): Promise<string> => {
  const signedIn = await completeSignIn(window.location.search).catch(() => false);
  window.history.replaceState(null, '', signedIn && readLines().length ? `/${cartLink}` : '/');
  return '/';
};

const { pathname } = window.location;
if (pathname === '/carrinho') window.history.replaceState(null, '', `/${cartLink}`);
const oldAccountPath = pathname.match(/^\/conta(?:\/(pedidos|seguranca|enderecos))?$/);
if (oldAccountPath) window.history.replaceState(null, '', `/${accountLink((oldAccountPath[1] ?? 'dados') as AccountSection)}`);
const path = pathname === '/callback' ? await finishSignIn() : window.location.pathname;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App path={path} />
    <Toaster />
  </StrictMode>,
);
