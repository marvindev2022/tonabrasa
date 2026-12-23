import { randomUUID } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Env } from '../src/config/env.js';
import { findZone, jumpedOrder, nextStatuses, StoreOrder } from '../src/modules/order/domain/order.js';
import { PrismaOrderRepository } from '../src/modules/order/infra/prisma-order.repository.js';
import { PrismaService } from '../src/shared/database/prisma.service.js';

describe('findZone', () => {
  it('ignores case and accents', () => {
    const zones = [{ neighborhood: 'Jardim América' }];

    expect(findZone(zones, ' jardim america ')).toBe(zones[0]);
    expect(findZone(zones, 'Centro')).toBeUndefined();
  });
});

describe('nextStatuses', () => {
  it('only moves forward, and picks the step that matches the fulfillment', () => {
    expect(nextStatuses('preparing', 'delivery')).toEqual(['ready', 'cancelled']);
    expect(nextStatuses('ready', 'delivery')).toEqual(['out_for_delivery', 'cancelled']);
    expect(nextStatuses('out_for_delivery', 'delivery')).toEqual(['completed', 'cancelled']);
    expect(nextStatuses('ready', 'pickup')).toEqual(['completed', 'cancelled']);
    expect(nextStatuses('preparing', 'pickup')).toEqual(['ready', 'cancelled']);
    expect(nextStatuses('completed', 'pickup')).toEqual([]);
    expect(nextStatuses('cancelled', 'pickup')).toEqual([]);
  });
});

describe('jumpedOrder', () => {
  const order = (number: number, status: string, productId: string) =>
    ({ number, status, channel: 'online', items: [{ productId, productName: productId }] }) as unknown as StoreOrder;

  it('points at the oldest unreleased order waiting for the same item', () => {
    const late = order(3, 'preparing', 'carne');

    expect(jumpedOrder(late, [order(2, 'preparing', 'carne'), order(1, 'received', 'carne'), late])?.number).toBe(1);
    expect(jumpedOrder(late, [order(1, 'ready', 'carne'), order(2, 'preparing', 'frango'), order(4, 'received', 'carne')])).toBeNull();
    expect(jumpedOrder(late, [order(1, 'pending_payment', 'carne')])).toBeNull();
  });

  it('sees the items inside an older combo', () => {
    const combo = { ...order(1, 'received', 'combo'), reserved: { combo: 1, carne: 2 } };

    expect(jumpedOrder(order(2, 'preparing', 'carne'), [combo])).toEqual({ number: 1, productName: 'carne' });
  });
});

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)('stock under concurrent orders', () => {
  const prisma = new PrismaService({ get: () => url } as unknown as ConfigService<Env, true>);
  const orders = new PrismaOrderRepository(prisma);
  const buyers = Array.from({ length: 5 }, () => randomUUID());
  let categoryId: string;
  let productId: string;

  const stock = async () =>
    (await prisma.product.findUniqueOrThrow({ where: { id: productId } })).stockQty;

  beforeAll(async () => {
    categoryId = (await prisma.category.create({ data: { name: `test-${randomUUID()}` } })).id;
    productId = (
      await prisma.product.create({
        data: { categoryId, name: 'Last one', priceCents: 100, stockQty: 1 },
      })
    ).id;
    for (const userId of buyers) {
      await prisma.cart.create({ data: { userId, items: { create: { productId, quantity: 1 } } } });
    }
  });

  afterAll(async () => {
    await prisma.order.deleteMany({ where: { userId: { in: buyers } } });
    await prisma.cart.deleteMany({ where: { userId: { in: buyers } } });
    await prisma.product.delete({ where: { id: productId } });
    await prisma.category.delete({ where: { id: categoryId } });
    await prisma.$disconnect();
  });

  it('sells the last unit once, ignores a repeated key and returns stock on cancel', async () => {
    const attempts = buyers.map((userId) => ({
      userId,
      order: {
        idempotencyKey: randomUUID(),
        fulfillment: 'pickup' as const,
        payOnReceipt: false,
        customerName: 'Test',
        customerPhone: '21999990000',
        expectedTotalCents: 100,
      },
    }));

    const results = await Promise.allSettled(
      attempts.map(({ userId, order }) => orders.place(userId, order)),
    );

    const won = results.findIndex((result) => result.status === 'fulfilled');
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(await stock()).toBe(0);

    const { userId, order } = attempts[won];
    const repeated = await orders.place(userId, order);
    expect(await orders.listByUser(userId)).toHaveLength(1);

    const cancellations = await Promise.all([
      orders.cancelPending(repeated.id, userId),
      orders.cancelPending(repeated.id, userId),
    ]);
    expect(cancellations.filter(Boolean)).toHaveLength(1);
    expect(await stock()).toBe(1);
  });

  it('cancels an order whose payment window ended and returns the stock', async () => {
    const [userId] = buyers;
    await prisma.cart.upsert({
      where: { userId },
      create: { userId, items: { create: { productId, quantity: 1 } } },
      update: { items: { deleteMany: {}, create: { productId, quantity: 1 } } },
    });
    const { id } = await orders.place(userId, {
      idempotencyKey: randomUUID(),
      fulfillment: 'pickup',
      payOnReceipt: false,
      customerName: 'Test',
      customerPhone: '21999990000',
      expectedTotalCents: 100,
    });
    await prisma.order.update({ where: { id }, data: { expiresAt: new Date(0) } });

    await orders.cancelExpired(new Date());

    expect((await prisma.order.findUniqueOrThrow({ where: { id } })).status).toBe('cancelled');
    expect(await stock()).toBe(1);
  });
});
