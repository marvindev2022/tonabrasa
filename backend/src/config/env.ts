import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.url(),
  REDIS_URL: z.url().default('redis://127.0.0.1:6390'),
  STORE_ID: z.uuid(),
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STORE_WEB_URL: z.string().optional(),
  WHATSAPP_WEBHOOK_URL: z.string().optional(),
  WHATSAPP_WEBHOOK_TOKEN: z.string().optional(),
  VAPID_SUBJECT: z.string().default('mailto:nao-responda@localhost.localdomain'),
  AUTH_PUBLIC_KEY: z.base64().transform((value) => Buffer.from(value, 'base64').toString('utf8')),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(2000),
  PUBLIC_URL: z.preprocess(
    (value) => (typeof value === 'string' && value.replace(/\/+$/, '')) || undefined,
    z.url().optional(),
  ),
  CORS_ORIGINS: z
    .string()
    .min(1)
    .transform((value) => value.split(',')),
});

export type Env = z.infer<typeof schema>;

const REQUIRED_IN_PRODUCTION = ['REDIS_URL', 'TRUST_PROXY_HOPS', 'PUBLIC_URL'];

export const validateEnv = (raw: Record<string, unknown>): Env => {
  const env = schema.parse(raw);
  const missing = REQUIRED_IN_PRODUCTION.filter((name) => !raw[name]);
  if (env.NODE_ENV === 'production' && missing.length > 0) {
    throw new Error(`Missing in production: ${missing.join(', ')}`);
  }
  return env;
};
