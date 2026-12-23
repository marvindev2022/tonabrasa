import { z } from 'zod';

export const movementSchema = z
  .object({
    productId: z.uuid(),
    type: z.enum(['entry', 'exit', 'loss', 'adjustment']),
    quantity: z.number().int().min(0).max(100_000),
    note: z.string().trim().max(200).default(''),
  })
  .refine((movement) => movement.type === 'adjustment' || movement.quantity > 0, {
    message: 'Quantity required',
    path: ['quantity'],
  });

export type NewMovement = z.infer<typeof movementSchema>;

export const stockAfter = (
  current: number | null,
  { type, quantity }: Pick<NewMovement, 'type' | 'quantity'>,
): number | null => {
  if (type === 'adjustment') return quantity;
  if (type === 'entry') return (current ?? 0) + quantity;
  return current !== null && current >= quantity ? current - quantity : null;
};
