import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.url(),
  REDIS_URL: z.url().default('redis://127.0.0.1:6390'),
  STORE_ID: z.uuid(),
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().default('mailto:nao-responda@localhost.localdomain'),
  AUTH_PUBLIC_KEY: z.base64().transform((value) => Buffer.from(value, 'base64').toString('utf8')),
  CORS_ORIGINS: z
    .string()
    .min(1)
    .transform((value) => value.split(',')),
});

export type Env = z.infer<typeof schema>;

export const validateEnv = (raw: Record<string, unknown>): Env => schema.parse(raw);
