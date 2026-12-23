import { z } from 'zod';

const isSecure = (value: string): boolean => {
  if (!URL.canParse(value)) return false;
  const { protocol, hostname } = new URL(value);
  return protocol === 'https:' || (protocol === 'http:' && hostname === 'localhost');
};

const secureUrl = z.url().refine(isSecure);
const origin = secureUrl.refine((value) => URL.canParse(value) && new URL(value).origin === value);

const fields = {
  name: z.string().trim().min(2).max(80),
  redirectUris: z.array(secureUrl).min(1).max(20),
  origins: z.array(origin).max(20),
};

export const newStoreSchema = z.object({ id: z.uuid().optional(), ...fields });

export const storeChangesSchema = z.object(fields).partial();

export const storeIdSchema = z.uuid();

export type NewStore = z.infer<typeof newStoreSchema>;

export type StoreChanges = z.infer<typeof storeChangesSchema>;

export type Store = NewStore & { id: string };
