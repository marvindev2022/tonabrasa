import { formatMoney } from '../../../store-web/src/features/money';

export const BRAND = 'var(--brand)';
export const MUTED = 'var(--muted)';
export const GRID = 'var(--line)';

export const axis = { stroke: MUTED, fontSize: 12, tickLine: false, axisLine: false };

export const tooltip = {
  contentStyle: { background: 'var(--surface)', border: `1px solid ${GRID}`, borderRadius: 10 },
  labelStyle: { color: 'var(--text)' },
  itemStyle: { color: 'var(--text)' },
  cursor: { fill: GRID, stroke: GRID },
};

export const shortMoney = (cents: number): string =>
  `R$ ${new Intl.NumberFormat('pt-BR', { notation: 'compact' }).format(cents / 100)}`;

export const money = (value: unknown): string => formatMoney(Number(value));
