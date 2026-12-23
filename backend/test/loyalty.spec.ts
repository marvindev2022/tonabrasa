import { describe, expect, it } from 'vitest';
import { loyaltyOf } from '../src/modules/order/domain/loyalty.js';

describe('loyaltyOf', () => {
  const purchases = (count: number, cents: number) => Array<number>(count).fill(cents);

  it('gives half of the average after ten purchases, once per block', () => {
    expect(loyaltyOf(purchases(9, 6000), 0)).toEqual({ progress: 9, goal: 10, rewardCents: 0 });
    expect(loyaltyOf(purchases(10, 6000), 0).rewardCents).toBe(3000);
    expect(loyaltyOf(purchases(10, 6000), 1)).toEqual({ progress: 0, goal: 10, rewardCents: 0 });
    expect(loyaltyOf([...purchases(10, 6000), ...purchases(10, 2000)], 1).rewardCents).toBe(1000);
  });
});
