import { describe, expect, it } from 'vitest';
import { byWeekday, change, comparison } from '../src/features/report-series';

const day = (key: string, revenueCents: number) => ({ key, quantity: 1, revenueCents });

describe('report series', () => {
  it('aligns each day with the same position of the previous period', () => {
    const doubled = [day('2026-12-19', 100), day('2026-12-20', 200), day('2026-12-21', 300), day('2026-12-22', 400)];

    expect(comparison(doubled.slice(2), doubled)).toEqual([
      { label: '21/12', current: 300, previous: 100 },
      { label: '22/12', current: 400, previous: 200 },
    ]);
  });

  it('groups by weekday and skips the change without a base', () => {
    expect(byWeekday([day('2026-12-22', 400)])[2]).toEqual({ label: 'Ter', revenueCents: 400 });
    expect(change(150, 100)).toBe(50);
    expect(change(150, 0)).toBeNull();
  });
});
