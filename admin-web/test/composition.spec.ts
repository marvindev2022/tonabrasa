import { describe, expect, it } from 'vitest';
import { Product } from '../src/features/catalog-api';
import { compositionOf, costOf } from '../src/features/pricing';

const part = (id: string, name: string, costCents: number) => ({ id, name, costCents, comboItems: [] }) as unknown as Product;

describe('composed product', () => {
  it('lists the weight of each cut and adds up the cost', () => {
    const products = [part('meat', 'Picanha · 100 g', 1299), part('rice', 'Arroz branco', 260)];
    const board = { costCents: null, comboItems: [{ productId: 'meat', quantity: 4 }, { productId: 'rice', quantity: 1 }] } as unknown as Product;

    expect(compositionOf(board, products).map((line) => line.replace(/\s/g, ' '))).toEqual(['400 g de Picanha: R$ 51,96', '1× Arroz branco: R$ 2,60']);
    expect(costOf(board, products)).toBe(5456);
  });
});
