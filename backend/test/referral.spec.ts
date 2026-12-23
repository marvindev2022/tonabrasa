import { describe, expect, it } from 'vitest';
import { referralProgress } from '../src/modules/delivery/domain/referral.js';

const days = (count: number) => Array.from({ length: count }, (_, day) => new Date(Date.UTC(2026, 0, day + 1)));

describe('courier referral', () => {
  it('pays when the friend completes the tenth delivery', () => {
    expect(referralProgress(days(9))).toMatchObject({ deliveries: 9, earnedAt: null });
    expect(referralProgress(days(12))).toMatchObject({ deliveries: 10, earnedAt: new Date(Date.UTC(2026, 0, 10)) });
  });
});
