import { randomUUID } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { Env } from '../src/config/env.js';
import { PrismaOrderRepository } from '../src/modules/order/infra/prisma-order.repository.js';
import { PrismaService } from '../src/shared/database/prisma.service.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { couponDiscount, couponSchema, endOfStoreDay } from '../src/modules/coupon/domain/coupon.js';

describe('coupon', () => {
  const input = { code: ' brasa10 ', title: 'Quarta na brasa', percent: 10, validUntil: '2026-12-31', active: true, featured: true };

  it('normalizes the code and rejects discounts above the limit', () => {
    expect(couponSchema.parse(input).code).toBe('BRASA10');
    expect(couponSchema.safeParse({ ...input, percent: 100 }).success).toBe(false);
  });

  it('stays valid until the end of the chosen day in store time', () => {
    expect(endOfStoreDay('2026-12-31').toISOString()).toBe('2027-01-01T02:59:59.999Z');
    expect(couponDiscount(4990, 10)).toBe(499);
  });
});

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)('ordering with a coupon', () => {
  const prisma = new PrismaService({ get: () => url } as unknown as ConfigService<Env, true>);
  const orders = new PrismaOrderRepository(prisma);
  const userId = randomUUID();
  const code = `T${userId.slice(0, 8)}`.toUpperCase();
  let categoryId: string;
  let productId: string;

  const fillCart = () => prisma.cart.upsert({
    where: { userId },
    create: { userId, items: { create: { productId, quantity: 1 } } },
    update: { items: { create: { productId, quantity: 1 } } },
  });

  const place = (expectedTotalCents: number) =>
    orders.place(userId, {
      idempotencyKey: randomUUID(),
      fulfillment: 'pickup',
      payOnReceipt: true,
      couponCode: code.toLowerCase(),
      customerName: 'Test',
      customerPhone: '21999990000',
      expectedTotalCents,
    });

  beforeAll(async () => {
    categoryId = (await prisma.category.create({ data: { name: `test-${randomUUID()}` } })).id;
    productId = (await prisma.product.create({ data: { categoryId, name: 'Skewer', priceCents: 1000 } })).id;
    await prisma.coupon.create({ data: { code, title: 'Test', percent: 10, expiresAt: new Date(Date.now() + 60_000) } });
  });

  afterAll(async () => {
    await prisma.order.deleteMany({ where: { userId } });
    await prisma.cart.deleteMany({ where: { userId } });
    await prisma.coupon.delete({ where: { code } });
    await prisma.product.delete({ where: { id: productId } });
    await prisma.category.delete({ where: { id: categoryId } });
    await prisma.$disconnect();
  });

  it('discounts once per customer and frees the coupon when the order is cancelled', async () => {
    await fillCart();
    const first = await place(900);
    expect(first).toMatchObject({ discountCents: 100, couponCode: code });

    await fillCart();
    await expect(place(900)).rejects.toThrow('Coupon already used');

    await orders.cancelPending(first.id, userId);
    await expect(place(900)).resolves.toMatchObject({ couponCode: code });
  });
});
