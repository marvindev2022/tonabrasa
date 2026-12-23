import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
  PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.url(),
  REDIS_URL: z.url().default('redis://127.0.0.1:6390'),
  JWT_PRIVATE_KEY: z.base64().transform((value) => Buffer.from(value, 'base64').toString('utf8')),
  ADMIN_API_KEY: z.string().min(32),
  LOGIN_URL: z.url().default('http://localhost:5175'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  SMTP_URL: z.string().optional(),
  MAIL_FROM: z.string().default('nao-responda@localhost'),
});

export type Env = z.infer<typeof schema>;

const REQUIRED_IN_PRODUCTION = ['REDIS_URL', 'TRUST_PROXY_HOPS', 'LOGIN_URL'];

export const validateEnv = (raw: Record<string, unknown>): Env => {
  const env = schema.parse(raw);
  const missing = REQUIRED_IN_PRODUCTION.filter((name) => !raw[name]);
  if (env.NODE_ENV === 'production' && missing.length > 0) {
    throw new Error(`Missing in production: ${missing.join(', ')}`);
  }
  return env;
};
