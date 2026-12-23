import { z } from 'zod';

export const couponCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .pipe(z.string().regex(/^[A-Z0-9]{3,20}$/));

export const couponSchema = z.object({
  code: couponCodeSchema,
  title: z.string().trim().min(2).max(60),
  percent: z.number().int().min(1).max(90),
  validUntil: z.iso.date(),
  active: z.boolean(),
  featured: z.boolean(),
});

export const endOfStoreDay = (date: string): Date => new Date(`${date}T23:59:59.999-03:00`);

export const couponDiscount = (subtotalCents: number, percent: number): number =>
  Math.round((subtotalCents * percent) / 100);
