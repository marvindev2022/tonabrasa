import { describe, expect, it } from 'vitest';
import { Catalog, Product } from '../src/features/catalog-api';
import { suggestPromotions } from '../src/features/promotions';

const product = (name: string, categoryId: string, priceCents: number, extra: Partial<Product> = {}) =>
  ({
    name,
    categoryId,
    priceCents,
    promoPriceCents: null,
    costCents: null,
    paused: false,
    stockQty: null,
    comboItems: [],
    ...extra,
  }) as Product;

describe('suggestPromotions', () => {
  const catalog: Catalog = {
    categories: [
      { id: 'meat', name: 'Carnes', active: true, isSides: false, isByWeight: false },
      { id: 'drink', name: 'Bebidas', active: true, isSides: false, isByWeight: false },
    ],
    products: [
      product('Picanha', 'meat', 5000),
      product('Cupim', 'meat', 4000),
      product('Maminha', 'meat', 4500),
      product('Fraldinha', 'meat', 4400),
      product('Suco', 'drink', 1000),
      product('Água', 'drink', 300, { stockQty: 0 }),
    ],
  };
  const totals = ['Picanha', 'Cupim', 'Maminha', 'Fraldinha'].map((key, index) => ({
    key,
    quantity: 40 - index,
    revenueCents: 0,
  }));

  it('pairs a best seller with the slowest item of another section that can be sold', () => {
    const [first] = suggestPromotions(catalog, totals);

    expect(first.best.name).toBe('Picanha');
    expect(first.slow.name).toBe('Suco');
    expect(first).toMatchObject({ priceCents: 6000, promoPriceCents: 5690, slowSold: 0 });
  });

  it('never suggests a price below the known cost', () => {
    const costly = {
      ...catalog,
      products: catalog.products.map((item) => ({ ...item, costCents: item.priceCents })),
    };

    expect(suggestPromotions(costly, totals)[0].promoPriceCents).toBe(6000);
  });
});
