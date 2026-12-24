import { z } from 'zod';

const fields = {
  categoryId: z.uuid(),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500),
  highlight: z.string().trim().max(60),
  photoUrl: z.url({ protocol: /^https?$/ }).nullable(),
  priceCents: z.number().int().min(0).max(10_000_000),
  stockQty: z.number().int().min(0).max(1_000_000).nullable(),
  dailyLimit: z.number().int().min(0).max(100_000).nullable(),
  promoPriceCents: z.number().int().min(0).max(10_000_000).nullable(),
  featured: z.boolean(),
  minStock: z.number().int().min(0).max(100_000).nullable(),
  costCents: z.number().int().min(0).max(10_000_000).nullable(),
  sidesIncluded: z.number().int().min(0).max(5),
  purchaseUnit: z.enum(['un', 'kg', 'l', 'pct']),
  purchaseCents: z.number().int().min(0).max(10_000_000).nullable(),
  portionSize: z.number().int().min(1).max(100_000),
  packSize: z.number().int().min(1).max(10_000),
  comboItems: z
    .array(z.object({ productId: z.uuid(), quantity: z.number().int().min(1).max(50) }))
    .max(20)
    .refine(
      (items) => new Set(items.map((item) => item.productId)).size === items.length,
      'Repeated item',
    ),
};

export const newProductSchema = z.object({
  ...fields,
  description: fields.description.default(''),
  highlight: fields.highlight.default(''),
  photoUrl: fields.photoUrl.default(null),
  stockQty: fields.stockQty.default(null),
  dailyLimit: fields.dailyLimit.default(null),
  promoPriceCents: fields.promoPriceCents.default(null),
  featured: fields.featured.default(false),
  minStock: fields.minStock.default(null),
  costCents: fields.costCents.default(null),
  sidesIncluded: fields.sidesIncluded.default(0),
  purchaseUnit: fields.purchaseUnit.default('un'),
  purchaseCents: fields.purchaseCents.default(null),
  portionSize: fields.portionSize.default(1),
  packSize: fields.packSize.default(1),
  comboItems: fields.comboItems.default([]),
});

export const productChangesSchema = z
  .object({ ...fields, active: z.boolean(), paused: z.boolean() })
  .partial();

export const productIdSchema = z.uuid();

export type NewProduct = z.infer<typeof newProductSchema>;

export type ProductChanges = z.infer<typeof productChangesSchema>;

export interface Product extends Omit<NewProduct, 'purchaseUnit'> {
  purchaseUnit: string;
  id: string;
  active: boolean;
  paused: boolean;
}

interface Stocked {
  active: boolean;
  paused: boolean;
  stockQty: number | null;
}

interface Component {
  quantity: number;
  product: Stocked & { name: string; category: { active: boolean } };
}

export const effectivePrice = (product: {
  priceCents: number;
  promoPriceCents: number | null;
}): number => product.promoPriceCents ?? product.priceCents;

export const availabilityOf = (product: Stocked, components: Component[]) => {
  const limits = components
    .filter((component) => component.product.stockQty !== null)
    .map((component) => Math.floor(component.product.stockQty! / component.quantity));
  if (product.stockQty !== null) limits.push(product.stockQty);
  return {
    onSale:
      product.active &&
      !product.paused &&
      components.every(
        ({ product: part }) => part.active && !part.paused && part.category.active,
      ),
    stockQty: limits.length ? Math.min(...limits) : null,
  };
};

export const costOf = (product: {
  costCents: number | null;
  comboItems: { quantity: number; product: { costCents: number | null } }[];
}): number | null => {
  if (product.costCents !== null || !product.comboItems.length) return product.costCents;
  return product.comboItems.reduce<number | null>(
    (sum, { quantity, product: part }) =>
      sum === null || part.costCents === null ? null : sum + quantity * part.costCents,
    0,
  );
};

const BY_WEIGHT_NAME = /^(.+) · (\d+) g$/;

export const contentsOf = (components: Component[]): string =>
  components
    .map(({ quantity, product }) => {
      const [, name, grams] = BY_WEIGHT_NAME.exec(product.name) ?? [];
      return grams ? `${quantity * Number(grams)} g de ${name}` : `${quantity}× ${product.name}`;
    })
    .join(' + ');

const PORTION_SYMBOLS: Record<string, string> = { kg: 'g', l: 'ml' };
const WRITTEN_WEIGHT = /\d+\s?(g|ml)\b/i;

export const describePortion = ({
  description,
  purchaseUnit,
  portionSize,
}: Pick<Product, 'description' | 'purchaseUnit' | 'portionSize'>): string => {
  const symbol = PORTION_SYMBOLS[purchaseUnit];
  if (!symbol) return description;
  const portion = `${portionSize} ${symbol}`;
  if (WRITTEN_WEIGHT.test(description)) return description.replace(WRITTEN_WEIGHT, portion);
  return description ? `${portion} · ${description}` : portion;
};
