import { describe, expect, it } from 'vitest';
import { collectsPayment, columns, statusFor, waitingFor } from '../src/features/order-board';
import { StoreOrder } from '../src/features/orders-api';

const order = (nextStatuses: string[], payOnReceipt = false) => ({ nextStatuses, payOnReceipt }) as StoreOrder;
const column = (key: string) => columns.find((item) => item.key === key)!;

describe('order board', () => {
  it('only moves an order to a column it can reach', () => {
    expect(statusFor(order(['preparing', 'cancelled']), column('preparing'))).toBe('preparing');
    expect(statusFor(order(['preparing', 'cancelled']), column('done'))).toBeUndefined();
    expect(statusFor(order(['paid', 'cancelled']), column('new'))).toBe('paid');
  });

  it('asks how it was paid before closing an unpaid order', () => {
    expect(collectsPayment(order(['completed'], true), 'completed')).toBe(true);
    expect(collectsPayment(order(['completed']), 'completed')).toBe(false);
  });

  it('shows how long the order is waiting', () => {
    const now = Date.parse('2026-12-22T12:00:00Z');
    expect(waitingFor('2026-12-22T11:48:00Z', now)).toBe('há 12 min');
    expect(waitingFor('2026-12-22T09:30:00Z', now)).toBe('há 2 h 30 min');
  });
});
