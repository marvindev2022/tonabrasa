import { useSyncExternalStore } from 'react';
import { claimCart, fetchCart } from './api';
import type { CartLine } from './local-cart';
import { isSignedIn } from './session';
import { storage } from './storage';

const listeners = new Set<() => void>();
let cached: { raw: string | null; lines: CartLine[] } = { raw: null, lines: [] };

export const readLines = (): CartLine[] => {
  const raw = storage.cartLines();
  if (raw !== cached.raw) cached = { raw, lines: raw ? (JSON.parse(raw) as CartLine[]) : [] };
  return cached.lines;
};

export const saveLines = (lines: CartLine[]) => {
  storage.saveCartLines(JSON.stringify(lines));
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

export const useCartLines = () => useSyncExternalStore(subscribe, readLines);

export const importServerCart = async () => {
  const id = storage.cartId();
  if (storage.cartLines() !== null || (!id && !isSignedIn())) return;
  const cart = isSignedIn() ? await claimCart(id) : await fetchCart(id!);
  if (storage.cartLines() === null) {
    saveLines(
      (cart?.items ?? []).map(({ productId, name, unitPriceCents, quantity, sides, observation }) => ({
        productId,
        name,
        priceCents: unitPriceCents,
        quantity,
        sides,
        observation,
      })),
    );
  }
  storage.saveCartId(null);
};
