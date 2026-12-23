import { describe, expect, it } from 'vitest';
import { fromCents, toCents } from '../src/features/price';

describe('price', () => {
  it('reads comma or dot as the decimal separator', () => {
    expect(['10', '10,5', '10.50', '1.200,90'].map(toCents)).toEqual([1000, 1050, 1050, 120090]);
    expect(fromCents(1050)).toBe('10,50');
    expect(fromCents(null)).toBe('');
  });
});
