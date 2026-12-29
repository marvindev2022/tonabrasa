import { useCallback, useEffect, useRef, useState } from 'react';
import { Cart, claimCart, fetchCart, fetchMenu, MenuCategory, setCartItem } from './api';
import { PendingQuantities, withPending } from './optimistic-cart';
import { isSignedIn } from './session';
import { storage } from './storage';
import { showToast } from './toast';

const REFRESH_MS = 5000;

const loadCart = async (): Promise<Cart | null> => {
  const id = storage.cartId();
  const cart = isSignedIn() ? await claimCart(id) : id ? await fetchCart(id) : null;
  storage.saveCartId(cart?.id ?? null);
  return cart;
};

export const useStore = () => {
  const [menu, setMenu] = useState<MenuCategory[] | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingQuantities>({});
  const wanted = useRef<PendingQuantities>({});
  const latest = useRef<Cart | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const refresh = useCallback(() => {
    fetchMenu().then(setMenu, () => undefined);
    queue.current = queue.current.then(async () => {
      try {
        latest.current = await loadCart();
        setCart(latest.current);
      } catch {
        return;
      }
    });
  }, []);

  const enqueue = useCallback((task: () => Promise<Cart | null>) => {
    queue.current = queue.current.then(async () => {
      try {
        latest.current = await task();
        setCart(latest.current);
      } catch {
        showToast('error', 'Não foi possível atualizar o carrinho. Pode não haver essa quantidade disponível.');
        refresh();
      }
    });
  }, [refresh]);

  useEffect(() => {
    fetchMenu()
      .then(setMenu)
      .catch(() => setError('Não foi possível carregar o cardápio.'));
    enqueue(loadCart);
  }, [enqueue]);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    const timer = setInterval(refreshIfVisible, REFRESH_MS);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [refresh]);

  const changeQuantity = useCallback(
    (productId: string, delta: number) => {
      const current = wanted.current[productId] ?? latest.current?.items.find((item) => item.productId === productId)?.quantity ?? 0;
      const quantity = Math.max(0, current + delta);
      if (quantity === current) return;
      wanted.current = { ...wanted.current, [productId]: quantity };
      setPending(wanted.current);
      enqueue(async () => {
        const saved = latest.current?.items.find((item) => item.productId === productId);
        if (wanted.current[productId] !== quantity || (!saved && quantity === 0)) return latest.current;
        const updated = await setCartItem({ cartId: storage.cartId(), productId, quantity });
        storage.saveCartId(updated.id);
        return updated;
      });
      queue.current = queue.current.then(() => {
        if (wanted.current[productId] !== quantity) return;
        const rest = Object.fromEntries(Object.entries(wanted.current).filter(([id]) => id !== productId));
        wanted.current = rest;
        setPending(rest);
      });
    },
    [enqueue],
  );

  const chooseSides = useCallback(
    (productId: string, sides: string[]) =>
      enqueue(async () => {
        const current = latest.current?.items.find((item) => item.productId === productId);
        if (!current) return latest.current;
        return setCartItem({ cartId: storage.cartId(), productId, quantity: current.quantity, sides });
      }),
    [enqueue],
  );

  const observe = useCallback(
    (productId: string, observation: string) =>
      enqueue(async () => {
        const current = latest.current?.items.find((item) => item.productId === productId);
        if (!current) return latest.current;
        return setCartItem({ cartId: storage.cartId(), productId, quantity: current.quantity, observation });
      }),
    [enqueue],
  );

  const settled = useCallback(() => queue.current, []);

  return { menu, cart: withPending(cart, menu, pending), error, changeQuantity, chooseSides, observe, settled };
};

export type Store = ReturnType<typeof useStore>;
