import { describe, expect, it } from 'vitest';
import { OrderRepository } from '../src/modules/order/app/order.repository.js';
import { OrderService } from '../src/modules/order/app/order.service.js';
import { RouteMap } from '../src/modules/order/infra/route-map.js';
import { StoreService } from '../src/modules/store/app/store.service.js';

const addressId = '7b0c6a52-3b0e-4f0a-9c3b-1f2b9a5d4e11';

describe('delivery quote', () => {
  it('measures an address once and prices it by distance', async () => {
    let address = { id: addressId, district: 'Imbariê', distanceMeters: null as number | null };
    let lookups = 0;
    const repository = {
      findAddress: async () => address,
      saveRoute: async (_id: string, route: { distanceMeters: number }) => {
        address = { ...address, ...route };
      },
      deliveryZones: async () => [{ neighborhood: 'Imbariê', feeCents: 500 }],
    } as unknown as OrderRepository;
    const store = {
      settings: async () => ({ location: '-22.65,-43.23', deliveryBaseCents: 300, deliveryPerKmCents: 150 }),
    } as unknown as StoreService;
    const routes = {
      measure: async () => {
        lookups += 1;
        return { latitude: -22.7, longitude: -43.3, distanceMeters: 2000 };
      },
    } as unknown as RouteMap;
    const service = new OrderService(repository, store, routes);

    await expect(service.deliveryQuote(addressId, 'customer')).resolves.toEqual({ feeCents: 600, distanceMeters: 2000 });
    await service.deliveryQuote(addressId, 'customer');
    expect(lookups).toBe(1);
  });
});
