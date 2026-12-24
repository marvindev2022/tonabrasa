import { describe, expect, it } from 'vitest';
import { alertsFor, audiencesFor } from '../src/modules/notification/domain/push.js';

const order = { id: 'order', number: 7, userId: 'buyer', channel: 'online', fulfillment: 'delivery', runId: null, deliveryIssue: null, run: null };
const audiences = (alerts: { audience: string }[]) => alerts.map(({ audience }) => audience);

describe('order alerts', () => {
  it('tells the store when the customer cancels and the courier when it is ready', () => {
    expect(audiences(alertsFor(order, 'cancelled', 'customer'))).toEqual(['store']);
    expect(audiences(alertsFor(order, 'ready', 'store'))).toEqual(['buyer', 'courier']);
    expect(audiences(alertsFor({ ...order, runId: 'run', run: { courierId: 'rider' } }, 'cancelled', 'store'))).toEqual(['buyer', 'rider']);
  });

  it('only lets each role read its own channel', () => {
    expect(audiencesFor('store', 'customer', 'me')).toBeNull();
    expect(audiencesFor('courier', 'store_staff', 'me')).toBeNull();
    expect(audiencesFor('customer', 'courier', 'me')).toEqual(['me']);
  });
});
