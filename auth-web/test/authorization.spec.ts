import { describe, expect, it } from 'vitest';
import { callbackUrl, readAuthorization } from '../src/features/authorization';

describe('authorization', () => {
  const search = '?storeId=s&redirectUri=https%3A%2F%2Floja.com%2Fcallback&codeChallenge=c&state=x';

  it('needs the store, the redirect URI and the challenge', () => {
    expect(readAuthorization(search)).toMatchObject({ storeId: 's', state: 'x' });
    expect(readAuthorization('?storeId=s')).toBeNull();
  });

  it('sends the code and the state back to the store', () => {
    expect(callbackUrl(readAuthorization(search)!, 'abc')).toBe(
      'https://loja.com/callback?code=abc&state=x',
    );
  });
});
