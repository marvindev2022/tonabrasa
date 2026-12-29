import { z } from 'zod';

export const cartIdSchema = z.uuid();

export const cartItemSchema = z.object({
  cartId: z.uuid().nullish(),
  productId: z.uuid(),
  quantity: z.number().int().min(0).max(99),
  sides: z.array(z.string().max(80)).max(5).nullish(),
  observation: z.string().trim().max(140).nullish(),
});

export const cartLinesSchema = z
  .array(cartItemSchema.omit({ cartId: true }).extend({ quantity: z.number().int().min(1).max(99) }))
  .min(1)
  .max(100)
  .refine((lines) => new Set(lines.map((line) => line.productId)).size === lines.length, 'Repeated product');

export interface NewCartItem {
  productId: string;
  quantity: number;
  notes: string | null;
  observation: string | null;
}

export interface CartProduct {
  name: string;
  priceCents: number;
  stockQty: number | null;
  onSale: boolean;
  sidesIncluded: number;
}

export interface StoredCartItem {
  productId: string;
  quantity: number;
  notes: string | null;
  observation: string | null;
  product: CartProduct;
}

export interface StoredCart {
  id: string;
  userId: string | null;
  items: StoredCartItem[];
}

export const canSell = (product: CartProduct, quantity: number): boolean =>
  product.onSale && (product.stockQty === null || product.stockQty >= quantity);

export const priceCart = ({ id, items }: StoredCart) => {
  const priced = items.map(({ productId, quantity, notes, observation, product }) => ({
    productId,
    quantity,
    sides: notes?.split(', ') ?? [],
    observation,
    name: product.name,
    unitPriceCents: product.priceCents,
    totalCents: product.priceCents * quantity,
    available: canSell(product, quantity),
  }));
  const totalCents = priced
    .filter((item) => item.available)
    .reduce((total, item) => total + item.totalCents, 0);
  return { id, items: priced, totalCents };
};

export type Cart = ReturnType<typeof priceCart>;
