import { describe, expect, it } from 'vitest';
import { StoreOrder } from '../src/modules/order/domain/order.js';
import { buildReport } from '../src/modules/order/domain/report.js';
import { stockAfter } from '../src/modules/stock/domain/movement.js';

describe('buildReport', () => {
  const now = new Date('2026-12-22T20:00:00Z');
  const order = (status: string, createdAt: string, totalCents: number) =>
    ({
      status,
      createdAt: new Date(createdAt),
      totalCents,
      channel: 'online',
      paymentMethod: 'pix',
      discountCents: 0,
      payOnReceipt: false,
      fulfillment: 'delivery',
      address: 'Rua A, 1  · Centro · São Paulo/SP · 01001000',
      userId: 'buyer',
      deliveryFeeCents: 0,
      items: [{ productName: 'Carne', quantity: 2, unitPriceCents: totalCents / 2, unitCostCents: totalCents / 8 }],
    }) as unknown as StoreOrder;

  it('counts only paid sales inside the period, by business day', () => {
    const report = buildReport(
      [
        order('completed', '2026-12-22T18:00:00Z', 2000),
        order('paid', '2026-12-22T01:00:00Z', 1000),
        order('pending_payment', '2026-12-22T18:00:00Z', 9000),
        order('cancelled', '2026-12-22T18:00:00Z', 9000),
        order('completed', '2026-12-01T18:00:00Z', 9000),
      ],
      2,
      now,
    );

    expect(report).toMatchObject({ revenueCents: 3000, orders: 2, averageCents: 1500, cancelled: 1 });
    expect(report).toMatchObject({ costCents: 750, profitCents: 2250, uncostedCents: 0 });
    expect(report.byDay.map((day) => [day.key, day.revenueCents])).toEqual([
      ['2026-12-21', 1000],
      ['2026-12-22', 2000],
    ]);
    expect(report).toMatchObject({ customers: 1, returningCustomers: 1 });
    expect(report.neighborhoods).toEqual([{ key: 'Centro', quantity: 2, revenueCents: 3000 }]);
    expect(report.products).toEqual([{ key: 'Carne', quantity: 4, revenueCents: 3000 }]);
  });
});

describe('report product names', () => {
  it('adds up a combo sold with and without its contents in the name', () => {
    const sale = (productName: string) =>
      ({ status: 'completed', channel: 'online', createdAt: new Date(), totalCents: 100, discountCents: 0, deliveryFeeCents: 0, address: null, userId: 'buyer', items: [{ productName, quantity: 1, unitPriceCents: 100, unitCostCents: null }] }) as unknown as StoreOrder;

    expect(buildReport([sale('Combo Galera'), sale('Combo Galera (3× Carne + 4× Coca-Cola)')], 2, new Date()).products).toEqual([
      { key: 'Combo Galera', quantity: 2, revenueCents: 200 },
    ]);
  });
});

describe('stockAfter', () => {
  it('never goes below zero', () => {
    expect(stockAfter(null, { type: 'entry', quantity: 5 })).toBe(5);
    expect(stockAfter(5, { type: 'loss', quantity: 2 })).toBe(3);
    expect(stockAfter(5, { type: 'exit', quantity: 6 })).toBeNull();
    expect(stockAfter(5, { type: 'adjustment', quantity: 0 })).toBe(0);
  });
});
