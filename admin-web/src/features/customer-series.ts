import { CustomerProfile } from './customer-api';

const DAY_MS = 24 * 60 * 60 * 1000;
const TOP = 8;

const frequencyRanges = [
  { label: '1 pedido', max: 1 },
  { label: '2 a 3', max: 3 },
  { label: '4 a 9', max: 9 },
  { label: '10 ou mais', max: Infinity },
];

const recencyRanges = [
  { label: 'Até 7 dias', max: 7 },
  { label: '8 a 15', max: 15 },
  { label: '16 a 30', max: 30 },
  { label: 'Mais de 30', max: Infinity },
];

const distribution = (ranges: { label: string; max: number }[], values: number[]) =>
  ranges.map(({ label, max }, index) => ({
    label,
    customers: values.filter((value) => value <= max && value > (ranges[index - 1]?.max ?? -Infinity)).length,
  }));

const topTotals = (entries: [string, number][]) => {
  const totals = new Map<string, number>();
  for (const [label, value] of entries) totals.set(label, (totals.get(label) ?? 0) + value);
  return [...totals]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, TOP);
};

export const byFrequency = (customers: CustomerProfile[]) =>
  distribution(frequencyRanges, customers.map((customer) => customer.orders));

export const byRecency = (customers: CustomerProfile[], now = new Date()) =>
  distribution(
    recencyRanges,
    customers.map((customer) => Math.floor((now.getTime() - new Date(customer.lastOrderAt).getTime()) / DAY_MS)),
  );

export const revenueByNeighborhood = (customers: CustomerProfile[]) =>
  topTotals(
    customers.flatMap(({ neighborhood, totalCents }): [string, number][] =>
      neighborhood ? [[neighborhood, totalCents]] : [],
    ),
  );

export const fansByProduct = (customers: CustomerProfile[]) =>
  topTotals(customers.map((customer): [string, number] => [customer.favoriteProducts[0].name, 1]));
