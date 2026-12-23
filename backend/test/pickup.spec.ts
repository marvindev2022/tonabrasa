import { describe, expect, it, vi } from 'vitest';
import { OrderService } from '../src/modules/order/app/order.service.js';

const id = '7b0c6a52-3b0e-4f0a-9c3b-1f2b9a5d4e11';

const serviceWith = (runId: string | null) => {
  const order = { id, status: 'ready', fulfillment: 'delivery', pickupCode: '4321', runId, items: [] };
  const advance = vi.fn(async () => true);
  const repository = { find: async () => order, listAll: async () => [order], advance };
  const service = new OrderService(...([repository] as unknown as ConstructorParameters<typeof OrderService>));
  const leave = (code: string) => service.advance(id, 'out_for_delivery', 'admin', null, { code, skip: true });
  const leaveByStore = () => service.advance(id, 'out_for_delivery', 'admin', null, { code: null, skip: false, byStore: true });
  return { leave, leaveByStore, advance };
};

describe('pickup at the store', () => {
  it('only lets an order leave with the code of the courier who took it', async () => {
    await expect(serviceWith(null).leave('4321')).rejects.toThrow('No courier');
    await expect(serviceWith('run').leave('0000')).rejects.toThrow('Wrong pickup code');
    const accepted = serviceWith('run');
    await accepted.leave('4321');
    expect(accepted.advance).toHaveBeenCalled();
  });

  it('lets the store deliver by itself only when no courier took the order', async () => {
    await expect(serviceWith('run').leaveByStore()).rejects.toThrow('Wrong pickup code');
    const unclaimed = serviceWith(null);
    await unclaimed.leaveByStore();
    expect(unclaimed.advance).toHaveBeenCalled();
  });
});
