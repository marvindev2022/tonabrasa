import { describe, expect, it } from 'vitest';
import { Product } from '../src/features/catalog-api';
import { priceFixes } from '../src/features/pricing';

const product = (id: string, priceCents: number, costCents: number | null) =>
  ({ id, name: id, categoryId: 'food', priceCents, costCents, comboItems: [] }) as unknown as Product;

describe('priceFixes', () => {
  it('raises only the items above the target and never lowers a healthy one', () => {
    const products = [product('expensive', 1000, 648), product('healthy', 1690, 400), product('no cost', 600, null)];

    expect(priceFixes(products, () => 45)).toEqual([{ id: 'expensive', name: 'expensive', fromCents: 1000, priceCents: 1490 }]);
  });
});
