import { useCallback, useEffect, useState } from 'react';
import { fetchMenu, MenuCategory, replaceCart } from './api';
import { importServerCart, readLines, saveLines, useCartLines } from './cart-lines';
import { changeDetails, changeLine, priceLines } from './local-cart';
import { showToast } from './toast';

const REFRESH_MS = 5000;

export const useStore = () => {
  const [menu, setMenu] = useState<MenuCategory[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lines = useCartLines();

  useEffect(() => {
    fetchMenu()
      .then(setMenu)
      .catch(() => setError('Não foi possível carregar o cardápio.'));
    importServerCart().catch(() => undefined);
  }, []);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') fetchMenu().then(setMenu, () => undefined);
    };
    const timer = setInterval(refreshIfVisible, REFRESH_MS);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, []);

  const changeQuantity = useCallback(
    (productId: string, delta: number) => {
      const { lines: next, limit } = changeLine(readLines(), menu, productId, delta);
      if (limit !== null) showToast('error', `Só temos ${limit} no momento.`);
      saveLines(next);
    },
    [menu],
  );

  const chooseSides = useCallback(
    (productId: string, sides: string[]) => saveLines(changeDetails(readLines(), productId, { sides })),
    [],
  );

  const observe = useCallback(
    (productId: string, observation: string) =>
      saveLines(changeDetails(readLines(), productId, { observation: observation || null })),
    [],
  );

  const syncCart = useCallback(
    () =>
      replaceCart(
        readLines().map(({ productId, quantity, sides, observation }) => ({ productId, quantity, sides, observation })),
      ),
    [],
  );

  return { menu, cart: priceLines(lines, menu), error, changeQuantity, chooseSides, observe, syncCart };
};

export type Store = ReturnType<typeof useStore>;
