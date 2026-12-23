import { useSyncExternalStore } from 'react';

export const accountSections = ['pedidos', 'dados', 'seguranca', 'enderecos'] as const;

export type AccountSection = (typeof accountSections)[number];

export const accountLink = (section: AccountSection) => `#conta/${section}`;

export const openAccount = (section: AccountSection) => {
  window.location.hash = accountLink(section);
};

export const switchAccount = (section: AccountSection) =>
  window.location.replace(accountLink(section));

export const cartLink = '#carrinho';

export const openCart = () => {
  window.location.hash = cartLink;
};

export const closeModal = () => {
  window.history.replaceState(null, '', window.location.pathname);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
};

const subscribe = (notify: () => void) => {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
};

const currentSection = (): AccountSection | null =>
  accountSections.find((section) => accountLink(section) === window.location.hash) ?? null;

export const useAccountSection = () => useSyncExternalStore(subscribe, currentSection);

export const useCartOpen = () => useSyncExternalStore(subscribe, () => window.location.hash === cartLink);
