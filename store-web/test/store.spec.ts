import { describe, expect, it } from 'vitest';
import { formatMoney, formatPrice } from '../src/features/money';
import { challengeOf } from '../src/features/session';

const plain = (value: string) => value.replace(/\s/g, ' ');

describe('money', () => {
  it('drops the cents of round card prices only', () => {
    expect(plain(formatPrice(900))).toBe('R$ 9');
    expect(plain(formatPrice(950))).toBe('R$ 9,50');
    expect(plain(formatMoney(2900))).toBe('R$ 29,00');
  });
});

describe('challengeOf', () => {
  it('matches the RFC 7636 example', async () => {
    expect(await challengeOf('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    );
  });
});
