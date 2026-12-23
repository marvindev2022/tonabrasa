import { describe, expect, it } from 'vitest';
import { newStoreSchema } from '../src/domain/store.js';

describe('newStoreSchema', () => {
  const store = {
    name: 'Churrasco',
    redirectUris: ['https://loja.com/callback'],
    origins: ['https://loja.com'],
  };

  it('accepts https and localhost', () => {
    expect(newStoreSchema.safeParse(store).success).toBe(true);
    expect(
      newStoreSchema.safeParse({ ...store, redirectUris: ['http://localhost:5173/callback'] })
        .success,
    ).toBe(true);
  });

  it('rejects insecure URLs and origins with a path', () => {
    for (const invalid of [
      { redirectUris: ['http://loja.com/callback'] },
      { redirectUris: ['javascript:alert(1)'] },
      { origins: ['https://loja.com/path'] },
      { origins: ['*'] },
    ]) {
      expect(newStoreSchema.safeParse({ ...store, ...invalid }).success).toBe(false);
    }
  });
});
