import { RouteMap } from '../src/modules/order/infra/route-map.js';
import { describe, expect, it } from 'vitest';
import { OrderRepository } from '../src/modules/order/app/order.repository.js';
import { OrderService } from '../src/modules/order/app/order.service.js';
import { StoreService } from '../src/modules/store/app/store.service.js';

const orderId = '7b0c2f0e-1111-4222-8333-944444444444';
const order = {
  id: orderId,
  number: 1,
  channel: 'online',
  status: 'out_for_delivery',
  fulfillment: 'delivery',
  payOnReceipt: false,
  deliveryCode: '4821',
  items: [],
};

const serviceWith = (attemptsLeft: number | null) => {
  const confirmed: boolean[] = [];
  const repository = {
    find: async () => order,
    listAll: async () => [order],
    countCodeAttempt: async () => attemptsLeft,
    advance: async (...args: unknown[]) => confirmed.push(args[4] as boolean) > 0,
  } as unknown as OrderRepository;
  return { service: new OrderService(repository, {} as StoreService, {} as RouteMap), confirmed };
};

describe('delivery code', () => {
  it('only closes a delivery with the right code, or an explicit skip', async () => {
    const { service, confirmed } = serviceWith(4);
    const finish = (code: string | null, skip = false) =>
      service.advance(orderId, 'completed', 'admin', null, { code, skip });

    await expect(finish(null)).rejects.toThrow('Wrong code|4');
    await expect(finish('0000')).rejects.toThrow('Wrong code|4');
    await finish('4821');
    await finish(null, true);

    expect(confirmed).toEqual([true, false]);
  });

  it('locks after too many wrong attempts and never shows the code to the store', async () => {
    const { service } = serviceWith(null);

    await expect(service.advance(orderId, 'completed', 'admin', null, { code: '4821', skip: false })).rejects.toThrow('Code locked');
    expect((await service.storeOrders())[0]).toMatchObject({ deliveryCode: null, needsCode: true });
  });
});
