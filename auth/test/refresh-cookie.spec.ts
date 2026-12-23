import { Request, Response } from 'express';
import { describe, expect, it } from 'vitest';
import { keepRefreshToken, readRefreshToken } from '../src/infra/refresh-cookie.js';

const request = (origin: string, cookie = '', json = true) =>
  ({ headers: { origin, cookie }, is: () => json }) as unknown as Request;

const cookieFor = (origin: string) => {
  let header = '';
  const response = {
    cookie: (name: string, value: string) => (header = `${name}=${value}`),
  } as unknown as Response;
  const body = keepRefreshToken(request(origin), response, { refreshToken: 'secret', expiresIn: 1 });
  return { header, body };
};

describe('refresh cookie', () => {
  it('keeps the refresh token out of the response body', () => {
    expect(cookieFor('http://store').body).toEqual({ expiresIn: 1 });
  });

  it('gives each front its own session', () => {
    const { header } = cookieFor('http://store');
    expect(readRefreshToken(request('http://store', `other=1; ${header}`))).toBe('secret');
    expect(readRefreshToken(request('http://admin', header))).toBeUndefined();
  });

  it('ignores the cookie on requests a plain form could send', () => {
    const { header } = cookieFor('http://store');
    expect(readRefreshToken(request('http://store', header, false))).toBeUndefined();
  });
});
