import { describe, expect, it } from 'vitest';
import { wazeLink } from '../src/features/navigation';

describe('wazeLink', () => {
  it('uses the coordinates, or searches the address without them', () => {
    expect(wazeLink({ latitude: -22.7, longitude: -43.3, address: 'Rua A' })).toContain('ll=-22.7,-43.3');
    expect(wazeLink({ latitude: null, longitude: null, address: 'Rua A, 1' })).toContain('q=Rua%20A%2C%201');
  });
});
