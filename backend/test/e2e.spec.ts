import { ChildProcess, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { ConfigService } from '@nestjs/config';
import { exportSPKI, generateKeyPair, SignJWT } from 'jose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Env } from '../src/config/env.js';
import { PrismaService } from '../src/shared/database/prisma.service.js';

const url = process.env.TEST_DATABASE_URL;
const port = 3999;
const storeId = randomUUID();
const neighborhood = `e2e-${storeId}`;

describe.skipIf(!url || !existsSync('dist/main.js'))('order from cart to delivery, through the API', () => {
  const prisma = new PrismaService({ get: () => url } as unknown as ConfigService<Env, true>);
  const users: string[] = [];
  let server: ChildProcess;
  let categoryId: string;
  let productId: string;
  let sign: (role: string) => Promise<string>;

  const call = async <T = unknown>(token: string, query: string, variables: object = {}): Promise<T> => {
    const response = await fetch(`http://127.0.0.1:${port}/graphql`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ query, variables }),
    });
    const body = (await response.json()) as { data: unknown; errors?: { message: string }[] };
    if (body.errors) throw new Error(body.errors[0].message);
    return body.data as T;
  };

  const placeDelivery = async (customer: string) => {
    const { setCartItem } = await call<{ setCartItem: { totalCents: number } }>(
      customer,
      'mutation ($input: SetCartItemInput!) { setCartItem(input: $input) { id totalCents } }',
      { input: { cartId: null, productId, quantity: 1, observation: ' sem cebola ' } },
    );
    const { saveAddress } = await call<{ saveAddress: { id: string }[] }>(
      customer,
      'mutation ($input: AddressInput!) { saveAddress(input: $input) { id } }',
      { input: { label: 'Casa', zipCode: '01001000', street: 'Rua Um', number: '1', complement: '', district: neighborhood, city: 'São Paulo', state: 'SP', isDefault: true } },
    );
    const { placeOrder } = await call<{ placeOrder: { id: string; number: number; deliveryCode: string } }>(
      customer,
      'mutation ($input: PlaceOrderInput!) { placeOrder(input: $input) { id number deliveryCode } }',
      { input: { idempotencyKey: randomUUID(), fulfillment: 'delivery', addressId: saveAddress[0].id, payOnReceipt: true, observation: 'tocar o interfone', customerName: 'Cliente', customerPhone: '11900000000', expectedTotalCents: setCartItem.totalCents + 500 } },
    );
    return placeOrder;
  };

  const advance = (staff: string, id: string, status: string, extra: object = {}) =>
    call<{ advanceOrder: { id: string }[] }>(
      staff,
      'mutation ($id: ID!, $status: String!, $paymentMethod: String, $code: String) { advanceOrder(id: $id, status: $status, paymentMethod: $paymentMethod, code: $code) { id status deliveryCode needsCode codeConfirmed } }',
      { id, status, ...extra },
    );

  beforeAll(async () => {
    const { publicKey, privateKey } = await generateKeyPair('EdDSA', { extractable: true });
    sign = (role) => {
      const subject = randomUUID();
      users.push(subject);
      return new SignJWT({ store: storeId, role })
        .setProtectedHeader({ alg: 'EdDSA' })
        .setSubject(subject)
        .setIssuer('auth')
        .setAudience('api')
        .setExpirationTime('5m')
        .sign(privateKey);
    };
    categoryId = (await prisma.category.create({ data: { name: neighborhood } })).id;
    productId = (await prisma.product.create({ data: { categoryId, name: neighborhood, priceCents: 1000, stockQty: 10 } })).id;
    await prisma.deliveryZone.create({ data: { neighborhood, feeCents: 500 } });
    server = spawn('node', ['dist/main.js'], {
      stdio: ['ignore', 'ignore', 'inherit'],
      env: {
        ...process.env,
        NODE_ENV: 'test',
        PORT: String(port),
        DATABASE_URL: url,
        STORE_ID: storeId,
        CORS_ORIGINS: 'http://localhost:5000',
        AUTH_PUBLIC_KEY: Buffer.from(await exportSPKI(publicKey)).toString('base64'),
      },
    });
    while (!(await fetch(`http://127.0.0.1:${port}/graphql`).then(() => true, () => false))) {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }, 30_000);

  afterAll(async () => {
    server?.kill();
    await prisma.order.deleteMany({ where: { userId: { in: users } } });
    await prisma.deliveryRun.deleteMany({ where: { courierId: { in: users } } });
    await prisma.cart.deleteMany({ where: { userId: { in: users } } });
    await prisma.address.deleteMany({ where: { userId: { in: users } } });
    await prisma.stockMovement.deleteMany({ where: { productId } });
    await prisma.deliveryZone.delete({ where: { neighborhood } });
    await prisma.product.delete({ where: { id: productId } });
    await prisma.category.delete({ where: { id: categoryId } });
    await prisma.$disconnect();
  });

  it('keeps the queue order and only closes a delivery with the customer code', async () => {
    const [first, second, staff, courier] = await Promise.all(['customer', 'customer', 'store_staff', 'courier'].map(sign));
    const older = await placeDelivery(first);
    const newer = await placeDelivery(second);

    await expect(call(first, '{ storeOrders { id } }')).rejects.toThrow();
    const { storeOrders } = await call<{ storeOrders: { id: string; observation: string; items: { observation: string }[] }[] }>(
      staff,
      '{ storeOrders { id observation items { observation } } }',
    );
    expect(storeOrders.find(({ id }) => id === older.id)).toMatchObject({
      observation: 'tocar o interfone',
      items: [{ observation: 'sem cebola' }],
    });
    await advance(staff, older.id, 'preparing');
    await advance(staff, newer.id, 'preparing');
    const { cookingDeliveries } = await call<{ cookingDeliveries: { id: string }[] }>(courier, '{ cookingDeliveries { id } }');
    expect(cookingDeliveries.map(({ id }) => id)).toEqual(expect.arrayContaining([older.id, newer.id]));
    await expect(advance(staff, newer.id, 'ready')).rejects.toThrow(`Queue violation|${older.number}`);
    await advance(staff, older.id, 'ready');
    await expect(advance(staff, older.id, 'out_for_delivery')).rejects.toThrow('No courier');
    await call(courier, 'mutation ($ids: [ID!]!) { startRun(orderIds: $ids) }', { ids: [older.id] });
    const { deliveryRun } = await call<{ deliveryRun: { orders: { pickupCode: string }[] } }>(
      courier,
      '{ deliveryRun { orders { pickupCode } } }',
    );
    const { advanceOrder } = await advance(staff, older.id, 'out_for_delivery', { code: deliveryRun.orders[0].pickupCode });
    expect(advanceOrder.find(({ id }) => id === older.id)).toMatchObject({ deliveryCode: null, needsCode: true });

    const wrong = older.deliveryCode === '0000' ? '1111' : '0000';
    await expect(advance(staff, older.id, 'completed', { paymentMethod: 'cash', code: wrong })).rejects.toThrow('Wrong code|9');
    const done = await advance(staff, older.id, 'completed', { paymentMethod: 'cash', code: older.deliveryCode });
    expect(done.advanceOrder.find(({ id }) => id === older.id)).toMatchObject({ status: 'completed', codeConfirmed: true });
    const { rateOrder } = await call<{ rateOrder: { id: string; rating: number | null }[] }>(
      first,
      'mutation ($id: ID!) { rateOrder(id: $id, stars: 5) { id rating } }',
      { id: older.id },
    );
    expect(rateOrder.find(({ id }) => id === older.id)).toMatchObject({ rating: 5 });
    await expect(call(second, 'mutation ($id: ID!) { rateOrder(id: $id, stars: 1) { id } }', { id: older.id })).rejects.toThrow('Order cannot be rated');
  });
});
