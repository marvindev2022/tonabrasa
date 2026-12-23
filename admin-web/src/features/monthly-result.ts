import { Expense } from './expense-api';

export const monthlyResult = (revenueCents: number, cmvRatio: number, expenses: Expense[]) => {
  const total = (kind: Expense['kind']) =>
    expenses.filter((expense) => expense.kind === kind).reduce((sum, expense) => sum + expense.value, 0);
  const fixedCents = total('fixed');
  const variableRatio = total('variable') / 10_000;
  const goodsCents = Math.round(revenueCents * cmvRatio);
  const variableCents = Math.round(revenueCents * variableRatio);
  const contribution = 1 - cmvRatio - variableRatio;
  return {
    goodsCents,
    variableCents,
    fixedCents,
    profitCents: revenueCents - goodsCents - variableCents - fixedCents,
    breakEvenCents: contribution > 0 ? Math.round(fixedCents / contribution) : null,
  };
};
