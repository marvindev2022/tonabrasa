import { describe, expect, it } from 'vitest';
import { analyze } from '../src/features/business-report';
import { Product } from '../src/features/catalog-api';
import { Report } from '../src/features/management-api';

const report = {
  revenueCents: 1_000_000,
  costedCents: 1_000_000,
  costCents: 300_000,
  uncostedCents: 0,
  averageCents: 5_000,
  orders: 200,
  deliveryFeeCents: 50_000,
  products: [{ key: 'Picanha', quantity: 100, revenueCents: 1_000_000 }],
} as Report;

describe('analyze', () => {
  it('turns costs into daily targets, item goals and actions', () => {
    const result = analyze({
      report,
      expenses: [{ id: '1', name: 'aluguel', kind: 'fixed', value: 500_000 }],
      products: [{ id: 'p', name: 'Picanha', costCents: 3_000, comboItems: [] } as unknown as Product],
      courierCents: 100_000,
      targetProfitCents: 400_000,
    });
    expect(result).toMatchObject({ profitCents: 100_000, breakEvenCents: 833_333, targetCents: 1_500_000 });
    expect(result.items[0]).toMatchObject({ goal: 150, margin: 0.7 });
    expect(result.actions.map(({ title }) => title)).toEqual(
      expect.arrayContaining(['Reduza o custo de aluguel', 'Venda mais 4 pedidos por dia', 'A entrega está dando prejuízo']),
    );
  });
});
