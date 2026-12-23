import { z } from 'zod';

export const expenseSchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    kind: z.enum(['fixed', 'variable']),
    value: z.number().int().min(1).max(100_000_000),
  })
  .refine((expense) => expense.kind === 'fixed' || expense.value <= 10_000, {
    message: 'Percent too high',
    path: ['value'],
  });

export const expenseIdSchema = z.uuid();
