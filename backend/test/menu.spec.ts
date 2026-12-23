import { describePortion } from '../src/modules/catalog/domain/product.js';
import { describe, expect, it } from 'vitest';
import { buildMenu } from '../src/modules/catalog/domain/menu.js';

describe('buildMenu', () => {
  const category = { id: 'c', name: 'Espetos', position: 0, active: true, isSides: false, isByWeight: false };
  const product = {
    id: 'p',
    categoryId: 'c',
    name: 'Carne',
    description: '',
    highlight: '',
    photoUrl: null,
    priceCents: 1000,
    stockQty: null,
    active: true,
    paused: false,
    featured: false,
    minStock: null,
    costCents: null,
    sidesIncluded: 0,
    promoPriceCents: null,
    dailyLimit: null,
    purchaseUnit: 'un', purchaseCents: null, portionSize: 1, packSize: 1, comboItems: [],
  };

  it('hides inactive categories, inactive products and empty categories', () => {
    expect(buildMenu([{ ...category, active: false }], [product])).toEqual([]);
    expect(buildMenu([category], [{ ...product, active: false }])).toEqual([]);
  });

  it('flags sold out and low stock without exposing larger stock', () => {
    const stocks = [null, 0, 3, 40];
    const [menu] = buildMenu(
      [category],
      stocks.map((stockQty) => ({ ...product, stockQty })),
    );

    expect(menu.products.map((item) => [item.soldOut, item.lowStock])).toEqual([
      [false, null],
      [true, 0],
      [false, 3],
      [false, null],
    ]);
  });

  it('shows the promotion and limits a combo by its components', () => {
    const combo = {
      ...product,
      id: 'combo',
      priceCents: 2500,
      promoPriceCents: 2000,
      comboItems: [{ productId: 'p', quantity: 2 }],
    };
    const itemsFor = (stockQty: number) =>
      buildMenu([category], [{ ...product, stockQty }, combo])[0].products[1];

    expect(itemsFor(5)).toMatchObject({
      contents: '2× Carne',
      priceCents: 2000,
      originalPriceCents: 2500,
      soldOut: false,
      lowStock: 2,
    });
    expect(itemsFor(1).soldOut).toBe(true);
  });
});

describe('describePortion', () => {
  const sold = (description: string, purchaseUnit = 'kg') => describePortion({ description, purchaseUnit, portionSize: 400 });

  it('shows the registered portion instead of the weight written in the description', () => {
    expect(sold('300 g, com vinagrete')).toBe('400 g, com vinagrete');
    expect(sold('Com farofa')).toBe('400 g · Com farofa');
    expect(sold('Pote 200 g', 'un')).toBe('Pote 200 g');
  });
});
