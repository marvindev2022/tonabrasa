import type { Cart, MenuCategory, MenuProduct } from './api';

export interface CartLine {
  productId: string;
  name: string;
  priceCents: number;
  quantity: number;
  sides: string[];
  observation: string | null;
}

const MAX_QUANTITY = 99;

const productsOf = (menu: MenuCategory[] | null) =>
  new Map<string, MenuProduct>(menu?.flatMap((category) => category.products).map((product) => [product.id, product]));

export const priceLines = (lines: CartLine[], menu: MenuCategory[] | null): Cart => {
  const products = productsOf(menu);
  const items = lines.map(({ productId, name, priceCents, quantity, sides, observation }) => {
    const product = products.get(productId);
    const unitPriceCents = product?.priceCents ?? priceCents;
    const available =
      !menu || (product !== undefined && !product.soldOut && (product.lowStock === null || quantity <= product.lowStock));
    return {
      productId,
      name: product?.name ?? name,
      quantity,
      sides,
      observation,
      unitPriceCents,
      totalCents: unitPriceCents * quantity,
      available,
    };
  });
  const totalCents = items.reduce((sum, item) => sum + (item.available ? item.totalCents : 0), 0);
  return { id: '', items, totalCents };
};

export const changeLine = (lines: CartLine[], menu: MenuCategory[] | null, productId: string, delta: number) => {
  const product = productsOf(menu).get(productId);
  const line = lines.find((item) => item.productId === productId);
  const current = line?.quantity ?? 0;
  const stock = product?.lowStock ?? MAX_QUANTITY;
  const wanted = Math.max(0, current + delta);
  const quantity = delta > 0 ? Math.min(wanted, Math.max(current, stock), MAX_QUANTITY) : wanted;
  const limit = quantity < wanted ? stock : null;
  if (quantity === current) return { lines, limit };
  if (quantity === 0) return { lines: lines.filter((item) => item.productId !== productId), limit };
  if (line) return { lines: lines.map((item) => (item === line ? { ...item, quantity } : item)), limit };
  if (!product) return { lines, limit };
  const { name, priceCents } = product;
  return { lines: [...lines, { productId, name, priceCents, quantity, sides: [], observation: null }], limit };
};

export const changeDetails = (
  lines: CartLine[],
  productId: string,
  details: Partial<Pick<CartLine, 'sides' | 'observation'>>,
) => lines.map((item) => (item.productId === productId ? { ...item, ...details } : item));
