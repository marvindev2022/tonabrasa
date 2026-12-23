import { NextFunction, Request, Response } from 'express';

const WINDOW_MS = 60_000;

export const rateLimit = (limit: number, now: () => number = Date.now) => {
  let windowEnd = 0;
  const hits = new Map<string, number>();
  return (request: Request, response: Response, next: NextFunction) => {
    if (now() >= windowEnd) {
      hits.clear();
      windowEnd = now() + WINDOW_MS;
    }
    const client = request.ip ?? '';
    const count = (hits.get(client) ?? 0) + 1;
    hits.set(client, count);
    if (count <= limit) return next();
    response.status(429).json({ errors: [{ message: 'Too many requests' }] });
  };
};
