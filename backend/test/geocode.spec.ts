import { afterEach, describe, expect, it, vi } from 'vitest';
import { RouteMap } from '../src/modules/order/infra/route-map.js';

afterEach(() => vi.unstubAllGlobals());

describe('address lookup', () => {
  it('never searches a street without its district', async () => {
    const searched: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      searched.push(new URL(url).searchParams.get('q')!);
      return { ok: true, json: async () => [] };
    });

    await new RouteMap().measure('-22.64,-43.22', { street: 'Rua Tobias Barreto', number: '35', district: 'Imbariê', city: 'Duque de Caxias', state: 'RJ' });

    expect(searched).toEqual([
      '35 Rua Tobias Barreto, Imbariê, Duque de Caxias, RJ, Brasil',
      'Rua Tobias Barreto, Imbariê, Duque de Caxias, RJ, Brasil',
      'Imbariê, Duque de Caxias, RJ, Brasil',
    ]);
  });
});
