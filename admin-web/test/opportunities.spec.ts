import { describe, expect, it } from 'vitest';
import { CustomerProfile } from '../src/features/customer-api';
import { findOpportunities } from '../src/features/opportunities';

const customer = (userId: string, orders: number, lastOrderAt: string) =>
  ({ userId, orders, lastOrderAt }) as CustomerProfile;

describe('findOpportunities', () => {
  const now = new Date('2026-12-22T12:00:00Z');
  const slots = [0, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, hour: 19, orders: 7 }));

  it('points at the weakest day, one-time buyers and lapsed regulars', () => {
    const found = findOpportunities(
      slots,
      [customer('new', 1, '2026-12-20T12:00:00Z'), customer('gone', 6, '2026-10-01T12:00:00Z')],
      now,
    );

    expect(found.map(({ id }) => id)).toEqual(['weak-day', 'second-order', 'loyal-lapsed']);
    expect(found[0].title).toBe('Movimentar Seg');
    expect(found[2].audience.map(({ userId }) => userId)).toEqual(['gone']);
  });

  it('suggests nothing without sales', () => {
    expect(findOpportunities([], [], now)).toEqual([]);
  });
});
