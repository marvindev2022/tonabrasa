import { Product, Purchase } from './catalog-api';

export const metricsOf = (priceCents: number, costCents: number) => ({
  profitCents: priceCents - costCents,
  cmv: Math.round((costCents / priceCents) * 100),
  margin: Math.round(((priceCents - costCents) / priceCents) * 100),
  markup: costCents ? priceCents / costCents : null,
});

export const suggestedPrice = (costCents: number, targetCmv: number): number =>
  Math.ceil((costCents * 100) / targetCmv / 100) * 100 - 10;

export const costOf = (product: Product, products: Product[]): number | null => {
  if (product.costCents !== null || !product.comboItems.length) return product.costCents;
  return product.comboItems.reduce<number | null>((total, item) => {
    const cost = products.find(({ id }) => id === item.productId)?.costCents ?? null;
    return total === null || cost === null ? null : total + cost * item.quantity;
  }, 0);
};

const perUnit = { un: 1, kg: 1000, l: 1000 };

export const purchasedSize = ({ purchaseUnit, packSize }: Purchase): number =>
  purchaseUnit === 'pct' ? packSize : perUnit[purchaseUnit];

export const portionCost = (purchase: Purchase): number | null =>
  purchase.purchaseCents === null
    ? null
    : Math.round((purchase.purchaseCents * purchase.portionSize) / purchasedSize(purchase));

export const yieldOf = (purchase: Purchase): number => purchasedSize(purchase) / purchase.portionSize;

export const purchaseOf = (product: Product, costCents: number | null): Purchase =>
  portionCost(product) === costCents
    ? product
    : { purchaseUnit: 'un', purchaseCents: costCents, portionSize: 1, packSize: 1 };

const WARNING_MARGIN = 10;

export const healthLabels = { ok: 'Certo', warning: 'Atenção', danger: 'Revisar', unknown: 'Sem custo' };

export const healthOf = (cmv: number | null, targetCmv: number): keyof typeof healthLabels => {
  if (cmv === null) return 'unknown';
  if (cmv <= targetCmv) return 'ok';
  return cmv <= targetCmv + WARNING_MARGIN ? 'warning' : 'danger';
};

const categoryTargets: [RegExp, number][] = [
  [/refrigerantes/i, 60],
  [/combos|espetos|cortes|porções|medida/i, 45],
];

export const defaultTargetOf = (categoryName: string): number =>
  categoryTargets.find(([pattern]) => pattern.test(categoryName))?.[1] ?? 35;

export const priceFixes = (products: Product[], targetOf: (categoryId: string) => number) =>
  products.flatMap((product) => {
    const cost = costOf(product, products);
    if (!cost) return [];
    const target = targetOf(product.categoryId);
    const health = healthOf(product.priceCents ? metricsOf(product.priceCents, cost).cmv : null, target);
    return health === 'warning' || health === 'danger'
      ? [{ id: product.id, name: product.name, fromCents: product.priceCents, priceCents: suggestedPrice(cost, target) }]
      : [];
  });

export const isComposed = (product: Product): boolean => product.costCents === null && product.comboItems.length > 0;

export const partsOf = (product: Product, products: Product[]) =>
  product.comboItems.map(({ productId, quantity }) => {
    const part = products.find(({ id }) => id === productId);
    const [, name = part?.name ?? '', grams] = /^(.+) · (\d+) g$/.exec(part?.name ?? '') ?? [];
    const step = grams ? Number(grams) : 1;
    return { productId, name, step, unit: grams ? 'g' : '×', amount: quantity * step, costCents: part?.costCents ?? null };
  });

export const itemsOf = (parts: { productId: string; step: number }[], amounts: number[]) =>
  parts.map(({ productId, step }, index) => ({ productId, quantity: amounts[index] / step }));

export const validItems = (items: { quantity: number }[]): boolean =>
  items.every(({ quantity }) => Number.isInteger(quantity) && quantity >= 1 && quantity <= 50);
