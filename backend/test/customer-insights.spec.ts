import { describe, expect, it } from 'vitest';
import { buildCustomerInsights } from '../src/modules/order/domain/customer-insights.js';
import { StoreOrder } from '../src/modules/order/domain/order.js';

describe('buildCustomerInsights', () => {
  const order = (userId: string, createdAt: string, productName: string, channel = 'online') =>
    ({
      userId,
      channel,
      status: 'completed',
      payOnReceipt: false,
      createdAt: new Date(createdAt),
      totalCents: 1000,
      customerName: userId,
      customerPhone: '21999999999',
      address: 'Rua A, 1 · Imbariê · Duque de Caxias/RJ · 25000000',
      items: [{ productName, quantity: 2 }],
    }) as unknown as StoreOrder;

  it('finds when, where and what each online customer buys, in store time', () => {
    const { customers, slots } = buildCustomerInsights(
      [
        order('ana', '2026-12-18T23:00:00Z', 'Picanha'),
        order('ana', '2026-12-11T23:00:00Z', 'Picanha'),
        order('ana', '2026-12-21T15:00:00Z', 'Cupim'),
        order('balcao', '2026-12-21T15:00:00Z', 'Cupim', 'counter'),
      ],
      30,
      new Date('2026-12-22T20:00:00Z'),
    );

    expect(customers).toHaveLength(1);
    expect(customers[0]).toMatchObject({
      orders: 3,
      totalCents: 3000,
      favoriteWeekday: 5,
      favoriteHour: 20,
      neighborhood: 'Imbariê',
      favoriteProducts: [
        { name: 'Picanha', quantity: 4 },
        { name: 'Cupim', quantity: 2 },
      ],
    });
    expect(slots).toContainEqual({ weekday: 5, hour: 20, orders: 2 });
  });
});
