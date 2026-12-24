import { describe, expect, it, vi } from 'vitest';
import { DeliveryService } from '../src/modules/delivery/app/delivery.service.js';
import { OrderService } from '../src/modules/order/app/order.service.js';
import { RouteMap } from '../src/modules/order/infra/route-map.js';
import { StoreService } from '../src/modules/store/app/store.service.js';
import { PrismaService } from '../src/shared/database/prisma.service.js';

const first = '7b0c6a52-3b0e-4f0a-9c3b-1f2b9a5d4e11';
const second = '8c1d7b63-4c1f-4a1b-8d4c-2a3c0b6e5f22';
const orders = [
  { id: first, latitude: -22.7, longitude: -43.3, createdAt: new Date() },
  { id: second, latitude: -22.6, longitude: -43.2, createdAt: new Date() },
];

const serviceWith = (taken: boolean, mine: object | null = null) => {
  const tx = {
    deliveryRun: { create: async () => ({ id: 'run' }) },
    order: { updateMany: vi.fn(async () => ({ count: taken ? 0 : 1 })) },
  };
  const prisma = {
    deliveryRun: { findFirst: async () => null },
    order: { findMany: async () => orders, findFirst: async () => mine, updateMany: async () => ({ count: 0 }) },
    $transaction: async (work: (client: typeof tx) => Promise<void>) => work(tx),
  } as unknown as PrismaService;
  const store = { settings: async () => ({ location: '-22.65,-43.23' }) } as unknown as StoreService;
  const routes = { trip: async () => ({ order: [1, 0], distanceMeters: 9000, path: [] }) } as unknown as RouteMap;
  const advance = vi.fn();
  const service = new DeliveryService(prisma, { advance } as unknown as OrderService, store, routes);
  return { service, advance };
};

describe('delivery run', () => {
  it('visits the stops in the order of the shortest trip', async () => {
    await expect(serviceWith(false).service.start('courier', [first, second])).resolves.toEqual([second, first]);
  });

  it('refuses an order someone else already took', async () => {
    await expect(serviceWith(true).service.start('courier', [first])).rejects.toThrow('Order already taken');
  });

  it('only reports problems on orders of the courier own run', async () => {
    await expect(serviceWith(false).service.reportIssue('courier', first, 'Cliente não atendeu')).rejects.toThrow('Delivery not found');
  });

  it('hides the customer and the location until the courier accepts', async () => {
    const offered = { ...orders[0], customerName: 'Ana', customerPhone: '21999999999', address: 'Rua A, 1  · Figueira · Caxias/RJ · 25000000', pickupCode: '1234', deliveryFeeCents: 700 };
    const prisma = { order: { findMany: async () => [offered] } } as unknown as PrismaService;
    const store = { settings: async () => ({ courierPercent: 60, fuelPriceCents: 620, kmPerLiter: 40 }) } as unknown as StoreService;
    const service = new DeliveryService(prisma, {} as OrderService, store, {} as RouteMap);

    await expect(service.waiting()).resolves.toMatchObject([
      { customerName: '', customerPhone: '', address: 'Figueira', latitude: null, longitude: null, pickupCode: null },
    ]);
  });

  it('only delivers orders of the courier own run', async () => {
    const { service, advance } = serviceWith(false);
    await expect(service.deliver('courier', first, '1234', null)).rejects.toThrow('Delivery not found');
    expect(advance).not.toHaveBeenCalled();
  });
});
