import { describe, expect, it } from 'vitest';
import { latestNumber } from '../src/features/new-orders';
import { StoreOrder } from '../src/features/orders-api';

describe('latestNumber', () => {
  it('is the highest order number, or zero without orders', () => {
    const orders = [{ number: 7 }, { number: 9 }, { number: 8 }] as StoreOrder[];

    expect(latestNumber(orders)).toBe(9);
    expect(latestNumber([])).toBe(0);
  });
});
