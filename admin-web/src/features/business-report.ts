import { formatMoney } from '../../../store-web/src/features/money';
import { Product } from './catalog-api';
import { Expense } from './expense-api';
import { Report } from './management-api';
import { monthlyResult } from './monthly-result';

const ASSUMED_CMV = 0.35;
const LOW_MARGIN = 0.5;
const PRICE_STEP = 0.05;
export const PERIOD_DAYS = 30;

interface Input {
  report: Report;
  expenses: Expense[];
  products: Product[];
  courierCents: number;
  targetProfitCents: number;
}

const percent = (ratio: number) => `${Math.round(ratio * 100)}%`;

const costOf = (product: Product | undefined, products: Product[]): number | null => {
  if (!product) return null;
  if (product.costCents !== null && product.costCents !== undefined) return product.costCents;
  if (!product.comboItems.length) return null;
  const parts = product.comboItems.map(({ productId, quantity }) => {
    const cost = products.find(({ id }) => id === productId)?.costCents;
    return cost === null || cost === undefined ? null : cost * quantity;
  });
  return parts.some((part) => part === null) ? null : parts.reduce<number>((sum, part) => sum + part!, 0);
};

export const analyze = ({ report, expenses, products, courierCents, targetProfitCents }: Input) => {
  const revenue = report.revenueCents;
  const cmv = report.costedCents ? report.costCents / report.costedCents : ASSUMED_CMV;
  const base = monthlyResult(revenue, cmv, expenses);
  const courierRatio = revenue ? courierCents / revenue : 0;
  const contribution = 1 - cmv - (revenue ? base.variableCents / revenue : 0) - courierRatio;
  const needed = (profit: number) => (contribution > 0 ? Math.round((base.fixedCents + profit) / contribution) : null);
  const breakEvenCents = needed(0);
  const targetCents = needed(targetProfitCents);
  const growth = targetCents && revenue ? targetCents / revenue : 0;
  const profitCents = base.profitCents - courierCents;

  const items = report.products.map(({ key, quantity, revenueCents }) => {
    const unit = quantity ? Math.round(revenueCents / quantity) : 0;
    const cost = costOf(products.find(({ name }) => name === key.split(' (')[0]), products);
    return {
      name: key.split(' (')[0],
      sold: quantity,
      revenueCents,
      priceCents: unit,
      margin: cost === null || !unit ? null : (unit - cost) / unit,
      goal: Math.ceil(quantity * growth),
    };
  });

  const outflows = [
    { name: 'Mercadoria', cents: base.goodsCents },
    { name: 'Motoboy (taxa e combustível)', cents: courierCents },
    ...expenses.map((expense) => ({
      name: expense.name,
      cents: expense.kind === 'fixed' ? expense.value : Math.round((revenue * expense.value) / 10_000),
    })),
  ]
    .filter(({ cents }) => cents > 0)
    .sort((first, second) => second.cents - first.cents);

  const actions: { title: string; detail: string }[] = [];
  const add = (title: string, detail: string) => actions.push({ title, detail });

  if (targetCents && targetCents > revenue && report.averageCents) {
    const orders = Math.ceil((targetCents - revenue) / report.averageCents / PERIOD_DAYS);
    add(
      `Venda mais ${orders} ${orders === 1 ? 'pedido' : 'pedidos'} por dia`,
      `Faltam ${formatMoney(targetCents - revenue)} no mês para a sua meta. Com o ticket médio de ${formatMoney(report.averageCents)}, é isso por dia.`,
    );
  }
  const weak = items.find(({ margin }) => margin !== null && margin < LOW_MARGIN);
  if (weak) {
    add(
      `Reveja o preço de ${weak.name}`,
      `Vende bem, mas a margem é de ${percent(weak.margin!)}. Subir 5% traria cerca de ${formatMoney(Math.round(weak.revenueCents * PRICE_STEP))} a mais por mês, se as vendas se mantiverem.`,
    );
  }
  const strong = [...items].filter(({ margin }) => margin !== null).sort((a, b) => b.margin! - a.margin! || a.sold - b.sold)[0];
  if (strong) {
    add(
      `Ofereça mais ${strong.name}`,
      `É o item de maior margem (${percent(strong.margin!)}) e saiu ${strong.sold} vezes. Coloque em destaque ou num combo.`,
    );
  }
  if (courierCents > report.deliveryFeeCents) {
    add(
      'A entrega está dando prejuízo',
      `O motoboy custou ${formatMoney(courierCents)} e as taxas cobraram ${formatMoney(report.deliveryFeeCents)}. Aumente o preço por km na aba Loja.`,
    );
  }
  const fixed = expenses.filter(({ kind }) => kind === 'fixed').sort((a, b) => b.value - a.value)[0];
  if (fixed && contribution > 0) {
    add(
      `Negocie o maior custo fixo: ${fixed.name}`,
      `Cortar 10% (${formatMoney(Math.round(fixed.value / 10))}) baixa em ${formatMoney(Math.round(fixed.value / 10 / contribution))} o quanto você precisa faturar para empatar.`,
    );
  }
  if (report.uncostedCents > 0) {
    add(
      'Cadastre o custo dos produtos que faltam',
      `${formatMoney(report.uncostedCents)} em vendas não têm custo cadastrado, então a margem deles é desconhecida.`,
    );
  }

  return {
    revenue,
    profitCents,
    contribution,
    breakEvenCents,
    targetCents,
    todayPerDayCents: Math.round(revenue / PERIOD_DAYS),
    breakEvenPerDayCents: breakEvenCents === null ? null : Math.round(breakEvenCents / PERIOD_DAYS),
    targetPerDayCents: targetCents === null ? null : Math.round(targetCents / PERIOD_DAYS),
    perOrderLeftCents: report.orders ? Math.round(profitCents / report.orders) : 0,
    outflows,
    items,
    actions,
  };
};
