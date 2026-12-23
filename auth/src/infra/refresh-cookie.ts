import { createHash } from 'node:crypto';
import { CookieOptions, Request, Response } from 'express';

const MAX_AGE = 30 * 24 * 60 * 60 * 1000;

const nameFor = (request: Request): string => {
  const origin = String(request.headers.origin ?? '');
  return `rt_${createHash('sha256').update(origin).digest('hex').slice(0, 16)}`;
};

const options = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

export const readRefreshToken = (request: Request): string | undefined => {
  if (!request.is('application/json')) return undefined;
  const prefix = `${nameFor(request)}=`;
  return String(request.headers.cookie ?? '')
    .split('; ')
    .find((pair) => pair.startsWith(prefix))
    ?.slice(prefix.length);
};

export const keepRefreshToken = <T extends { refreshToken: string }>(
  request: Request,
  response: Response,
  { refreshToken, ...tokens }: T,
): Omit<T, 'refreshToken'> => {
  response.cookie(nameFor(request), refreshToken, { ...options(), maxAge: MAX_AGE });
  return tokens;
};

export const dropRefreshToken = (request: Request, response: Response): void => {
  response.clearCookie(nameFor(request), options());
};
