import { z } from 'zod';

const text = (max: number) => z.string().trim().min(1).max(max);

export const addressIdSchema = z.uuid();

export const addressSchema = z.object({
  id: z.uuid().nullish(),
  label: text(30),
  zipCode: z
    .string()
    .transform((value) => value.replace(/\D/g, ''))
    .pipe(z.string().length(8)),
  street: text(120),
  number: text(10),
  complement: z.string().trim().max(60).default(''),
  district: text(60),
  city: text(60),
  state: z.string().trim().toUpperCase().pipe(z.string().regex(/^[A-Z]{2}$/)),
  isDefault: z.boolean().default(false),
});

export type AddressData = Omit<z.infer<typeof addressSchema>, 'id'>;

export interface Address extends AddressData {
  id: string;
}

export const MAX_ADDRESSES = 10;
