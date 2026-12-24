import { describe, expect, it } from 'vitest';
import { StoreOrder } from '../src/features/orders-api';
import { filterSales, noFilters } from '../src/features/sales-filter';

const sale = (number: number, patch: Partial<StoreOrder>) =>
  ({ number, channel: 'online', paymentMethod: 'pix', fulfillment: 'delivery', customerName: 'Ana', ...patch }) as StoreOrder;

describe('filterSales', () => {
  const sales = [sale(1, {}), sale(2, { channel: 'counter', paymentMethod: null, fulfillment: 'pickup', customerName: '' })];
  const numbers = (patch: Partial<typeof noFilters>) => filterSales(sales, { ...noFilters, ...patch }).map(({ number }) => number);

  it('combines origin, payment, delivery type and search, newest first', () => {
    expect(numbers({})).toEqual([2, 1]);
    expect(numbers({ channel: 'counter', payment: 'unknown' })).toEqual([2]);
    expect(numbers({ fulfillment: 'pickup' })).toEqual([]);
    expect(numbers({ search: 'ana' })).toEqual([1]);
    expect(numbers({ search: '#2' })).toEqual([2]);
  });
});
