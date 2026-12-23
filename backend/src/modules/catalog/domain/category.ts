import { z } from 'zod';

const name = z.string().trim().min(2).max(80);

export const newCategorySchema = z.object({ name });

export const categoryChangesSchema = z.object({
  name: name.optional(),
  active: z.boolean().optional(),
  isSides: z.boolean().optional(),
  isByWeight: z.boolean().optional(),
});

export const categoryIdSchema = z.uuid();

export const categoryOrderSchema = z.array(categoryIdSchema);

export type NewCategory = z.infer<typeof newCategorySchema>;

export type CategoryChanges = z.infer<typeof categoryChangesSchema>;

export interface Category extends NewCategory {
  id: string;
  position: number;
  active: boolean;
  isSides: boolean;
  isByWeight: boolean;
}
