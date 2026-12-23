import { Catalog, Product } from './catalog-api';
import { CustomerProfile } from './customer-api';
import { Total } from './management-api';

const SUGGESTIONS = 4;
const SLOW_ITEM_DISCOUNT = 0.3;
export const LAPSED_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface Suggestion {
  best: Product;
  slow: Product;
  bestSold: number;
  slowSold: number;
  priceCents: number;
  promoPriceCents: number;
  costCents: number | null;
}

const priceOf = (product: Product) => product.promoPriceCents ?? product.priceCents;

const endingInNinety = (cents: number) => Math.floor((cents - 90) / 100) * 100 + 90;

export const suggestPromotions = ({ categories, products }: Catalog, totals: Total[]): Suggestion[] => {
  const sold = new Map(totals.map((total) => [total.key, total.quantity]));
  const soldOf = (product: Product) => sold.get(product.name) ?? 0;
  const sellable = products.filter(
    (product) =>
      !product.paused &&
      product.stockQty !== 0 &&
      product.comboItems.length === 0 &&
      categories.some((category) => category.id === product.categoryId && category.active),
  );
  const mains = sellable.filter((product) => !categories.find(({ id }) => id === product.categoryId)?.isSides);
  const bestSellers = [...mains].sort((a, b) => soldOf(b) - soldOf(a)).slice(0, SUGGESTIONS);
  const slowest = sellable.filter((product) => !bestSellers.includes(product)).sort((a, b) => soldOf(a) - soldOf(b));

  return bestSellers.flatMap((best) => {
    const index = slowest.findIndex((product) => product.categoryId !== best.categoryId);
    if (index < 0) return [];
    const [slow] = slowest.splice(index, 1);
    const costCents = best.costCents === null || slow.costCents === null ? null : best.costCents + slow.costCents;
    const discounted = endingInNinety(priceOf(best) + priceOf(slow) * (1 - SLOW_ITEM_DISCOUNT));
    return [
      {
        best,
        slow,
        bestSold: soldOf(best),
        slowSold: soldOf(slow),
        priceCents: priceOf(best) + priceOf(slow),
        promoPriceCents: Math.max(discounted, costCents ?? 0),
        costCents,
      },
    ];
  });
};

export const daysSince = (date: string, now: Date) => (now.getTime() - new Date(date).getTime()) / DAY_MS;

export const lapsedFans = (customers: CustomerProfile[], productName: string, now = new Date()) =>
  customers.filter(
    (customer) =>
      daysSince(customer.lastOrderAt, now) > LAPSED_DAYS &&
      customer.favoriteProducts.some((product) => product.name === productName),
  );
