import { describe, expect, it } from 'vitest';
import { Product } from '../src/features/catalog-api';
import { costOf, itemsOf, partsOf, validItems } from '../src/features/pricing';

const part = (id: string, name: string, costCents: number) => ({ id, name, costCents, comboItems: [] }) as unknown as Product;

describe('composed product', () => {
  it('recalculates the cost when the admin changes a weight', () => {
    const products = [part('meat', 'Picanha · 100 g', 1299), part('rice', 'Arroz branco', 260)];
    const board = { costCents: null, comboItems: [{ productId: 'meat', quantity: 4 }, { productId: 'rice', quantity: 1 }] } as unknown as Product;

    const parts = partsOf(board, products);
    expect(parts.map(({ name, amount, unit }) => [name, amount, unit])).toEqual([['Picanha', 400, 'g'], ['Arroz branco', 1, '×']]);
    expect(costOf(board, products)).toBe(5456);

    const edited = itemsOf(parts, [600, 2]);
    expect(costOf({ ...board, comboItems: edited }, products)).toBe(8314);
    expect(validItems(edited)).toBe(true);
    expect(validItems(itemsOf(parts, [250, 1]))).toBe(false);
  });
});
