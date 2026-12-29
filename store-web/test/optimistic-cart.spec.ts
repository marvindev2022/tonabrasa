import { describe, expect, it } from 'vitest';
import type { MenuCategory } from '../src/features/api';
import { withPending } from '../src/features/optimistic-cart';

const menu = [{ products: [{ id: 'p1', name: 'Picanha', priceCents: 5000 }] }] as MenuCategory[];

describe('withPending', () => {
  it('shows a new item before the server answers', () => {
    expect(withPending(null, menu, { p1: 1 })).toMatchObject({ totalCents: 5000, items: [{ name: 'Picanha', quantity: 1 }] });
  });

  it('changes and removes items already in the cart', () => {
    const cart = withPending(null, menu, { p1: 1 });
    expect(withPending(cart, menu, { p1: 3 })?.totalCents).toBe(15000);
    expect(withPending(cart, menu, { p1: 0 })?.items).toEqual([]);
  });
});
