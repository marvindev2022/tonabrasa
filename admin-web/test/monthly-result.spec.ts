import { describe, expect, it } from 'vitest';
import { monthlyResult } from '../src/features/monthly-result';

describe('monthlyResult', () => {
  const expenses = [
    { id: '1', name: 'Aluguel', kind: 'fixed' as const, value: 200_000 },
    { id: '2', name: 'Cartão', kind: 'variable' as const, value: 500 },
  ];

  it('subtracts goods, variable and fixed costs and finds the break-even revenue', () => {
    expect(monthlyResult(1_000_000, 0.35, expenses)).toEqual({
      goodsCents: 350_000,
      variableCents: 50_000,
      fixedCents: 200_000,
      profitCents: 400_000,
      breakEvenCents: 333_333,
    });
  });

  it('has no break-even when every sale loses money', () => {
    expect(monthlyResult(1000, 0.98, expenses).breakEvenCents).toBeNull();
  });
});
