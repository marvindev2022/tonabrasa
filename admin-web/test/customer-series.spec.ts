import { describe, expect, it } from 'vitest';
import { CustomerProfile } from '../src/features/customer-api';
import { byFrequency, byRecency, fansByProduct, revenueByNeighborhood } from '../src/features/customer-series';

const customer = (orders: number, lastOrderAt: string, neighborhood: string | null) =>
  ({
    orders,
    lastOrderAt,
    neighborhood,
    totalCents: 1000,
    favoriteProducts: [{ name: 'Picanha', quantity: 1 }],
  }) as CustomerProfile;

describe('customer series', () => {
  const customers = [
    customer(1, '2026-12-22T12:00:00Z', 'Imbariê'),
    customer(3, '2026-12-10T12:00:00Z', 'Imbariê'),
    customer(12, '2026-10-01T12:00:00Z', null),
  ];

  it('groups customers by how often and how recently they bought', () => {
    expect(byFrequency(customers).map((range) => range.customers)).toEqual([1, 1, 0, 1]);
    expect(byRecency(customers, new Date('2026-12-22T13:00:00Z')).map((range) => range.customers)).toEqual([1, 1, 0, 1]);
  });

  it('totals revenue by neighborhood and fans by favorite product', () => {
    expect(revenueByNeighborhood(customers)).toEqual([{ label: 'Imbariê', value: 2000 }]);
    expect(fansByProduct(customers)).toEqual([{ label: 'Picanha', value: 3 }]);
  });
});
