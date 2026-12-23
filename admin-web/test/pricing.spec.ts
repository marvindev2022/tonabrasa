import { describe, expect, it } from 'vitest';
import { Product } from '../src/features/catalog-api';
import { costOf, defaultTargetOf, healthOf, metricsOf, portionCost, purchaseOf, suggestedPrice, yieldOf } from '../src/features/pricing';

describe('pricing', () => {
  it('tells cost share, margin and markup apart', () => {
    expect(metricsOf(3000, 1000)).toEqual({ profitCents: 2000, cmv: 33, margin: 67, markup: 3 });
  });

  it('suggests a price ending in ninety cents that keeps the cost under the target', () => {
    expect(suggestedPrice(1000, 35)).toBe(2890);
    expect(metricsOf(suggestedPrice(1000, 35), 1000).cmv).toBeLessThanOrEqual(35);
  });

  it('adds up the cost of a combo only when every part has one', () => {
    const part = (id: string, costCents: number | null) => ({ id, costCents, comboItems: [] }) as unknown as Product;
    const combo = { costCents: null, comboItems: [{ productId: 'a', quantity: 2 }] } as unknown as Product;

    expect(costOf(combo, [part('a', 300)])).toBe(600);
    expect(costOf(combo, [part('a', null)])).toBeNull();
  });
});

describe('portion cost', () => {
  const product = { purchaseUnit: 'kg', purchaseCents: 6500, portionSize: 400, packSize: 1 } as Product;

  it('turns the price paid per kilo into the cost of one portion', () => {
    expect(portionCost(product)).toBe(2600);
    expect(purchaseOf(product, 2600)).toBe(product);
    expect(purchaseOf(product, 3000)).toEqual({ purchaseUnit: 'un', purchaseCents: 3000, portionSize: 1, packSize: 1 });
  });

  it('splits a pack into the sales it yields', () => {
    const cheese = { purchaseUnit: 'pct', purchaseCents: 2000, portionSize: 1, packSize: 5 } as Product;

    expect(portionCost(cheese)).toBe(400);
    expect(yieldOf(cheese)).toBe(5);
  });
});

describe('healthOf', () => {
  it('grades the cost share against the target', () => {
    expect([30, 35, 45, 46, null].map((cmv) => healthOf(cmv, 35))).toEqual(['ok', 'ok', 'warning', 'danger', 'unknown']);
  });
});

describe('defaultTargetOf', () => {
  it('accepts a higher cost share for drinks bought ready and for meat', () => {
    expect(['Refrigerantes e águas', 'Espetos', 'Drinks'].map(defaultTargetOf)).toEqual([60, 45, 35]);
  });
});
