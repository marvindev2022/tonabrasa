import type { Cart, CartItem, MenuCategory } from './api';

export type PendingQuantities = Record<string, number>;

export const withPending = (cart: Cart | null, menu: MenuCategory[] | null, pending: PendingQuantities): Cart | null => {
  const changed = Object.keys(pending);
  if (!changed.length) return cart;
  const current = cart?.items ?? [];
  const added = (menu ?? [])
    .flatMap((category) => category.products)
    .filter(({ id }) => id in pending && !current.some((item) => item.productId === id))
    .map(
      ({ id, name, priceCents }): CartItem => ({
        productId: id,
        name,
        quantity: 0,
        sides: [],
        observation: null,
        unitPriceCents: priceCents,
        totalCents: 0,
        available: true,
      }),
    );
  const items = [...current, ...added]
    .map((item) => {
      const quantity = pending[item.productId] ?? item.quantity;
      return { ...item, quantity, totalCents: item.unitPriceCents * quantity };
    })
    .filter((item) => item.quantity > 0);
  const totalCents = items.reduce((sum, item) => sum + (item.available ? item.totalCents : 0), 0);
  return { id: cart?.id ?? '', items, totalCents };
};
