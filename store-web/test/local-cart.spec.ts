import { describe, expect, it } from 'vitest';
import type { MenuCategory } from '../src/features/api';
import { changeDetails, changeLine, priceLines } from '../src/features/local-cart';

const menuWith = (lowStock: number | null, soldOut = false) =>
  [{ products: [{ id: 'p1', name: 'Picanha', priceCents: 5000, lowStock, soldOut }] }] as MenuCategory[];

describe('local cart', () => {
  it('adds, changes, details and removes a line without the server', () => {
    const menu = menuWith(null);
    const added = changeLine([], menu, 'p1', 1).lines;
    const doubled = changeDetails(changeLine(added, menu, 'p1', 1).lines, 'p1', { observation: 'bem passada' });
    expect(priceLines(doubled, menu)).toMatchObject({
      totalCents: 10000,
      items: [{ quantity: 2, observation: 'bem passada', available: true }],
    });
    expect(changeLine(doubled, menu, 'p1', -2).lines).toEqual([]);
  });

  it('stops at the remaining stock and leaves sold out lines out of the total', () => {
    const added = changeLine([], menuWith(2), 'p1', 5);
    expect(added).toMatchObject({ limit: 2, lines: [{ quantity: 2 }] });
    expect(priceLines(added.lines, menuWith(null, true))).toMatchObject({ totalCents: 0, items: [{ available: false }] });
    expect(changeLine(added.lines, menuWith(1), 'p1', -1).lines).toMatchObject([{ quantity: 1 }]);
  });
});
