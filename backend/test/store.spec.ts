import { describe, expect, it } from 'vitest';
import { crc16, pixCode } from '../src/modules/store/domain/pix.js';
import { isOpen } from '../src/modules/store/domain/settings.js';

describe('isOpen', () => {
  const closed = { open: '18:00', close: '23:00' };
  const overnight = { open: '18:00', close: '02:00' };
  const at = (iso: string) => new Date(iso);

  it('follows Sao Paulo time, past midnight and the manual pause', () => {
    const hours = [null, null, closed, overnight, null, null, null];
    expect(isOpen({ hours, paused: false }, at('2026-12-22T22:00:00Z'))).toBe(true);
    expect(isOpen({ hours, paused: false }, at('2026-12-22T15:00:00Z'))).toBe(false);
    expect(isOpen({ hours, paused: false }, at('2026-12-24T04:00:00Z'))).toBe(true);
    expect(isOpen({ hours, paused: false }, at('2026-12-24T06:00:00Z'))).toBe(false);
    expect(isOpen({ hours: null, paused: true })).toBe(false);
    expect(isOpen({ hours: null, paused: false })).toBe(true);
  });
});

describe('pixCode', () => {
  it('builds a BR Code ending in its checksum', () => {
    expect(crc16('123456789')).toBe('29B1');
    const code = pixCode({
      key: 'loja@exemplo.com',
      name: 'Espetaria São João',
      city: 'São Paulo',
      amountCents: 1050,
      reference: 'PEDIDO12',
    });
    expect(code).toContain('540510.50');
    expect(code).toContain('5918Espetaria Sao Joao');
    expect(code.slice(-4)).toBe(crc16(code.slice(0, -4)));
  });
});
