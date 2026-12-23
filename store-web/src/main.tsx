import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app';
import { Toaster } from './components/toaster';
import { accountLink, AccountSection, cartLink } from './features/account-modal';
import { claimCart } from './features/api';
import { completeSignIn } from './features/session';
import { storage } from './features/storage';
import './styles.css';

const finishSignIn = async (): Promise<string> => {
  const signedIn = await completeSignIn(window.location.search).catch(() => false);
  if (signedIn) {
    const cart = await claimCart(storage.cartId()).catch(() => null);
    if (cart) storage.saveCartId(cart.id);
  }
  window.history.replaceState(null, '', signedIn && storage.cartId() ? `/${cartLink}` : '/');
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
