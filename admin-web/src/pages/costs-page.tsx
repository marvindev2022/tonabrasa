import { useCallback, useEffect, useState } from 'react';
import { Skeleton } from '../../../store-web/src/components/skeleton';
import { formatMoney } from '../../../store-web/src/features/money';
import { useAction } from '../../../store-web/src/features/use-action';
import { BusinessReport } from '../components/business-report';
import { ExpenseList } from '../components/expense-list';
import { Metric } from '../components/metric';
import { addExpense, deleteExpense, Expense, fetchExpenses } from '../features/expense-api';
import { monthlyResult } from '../features/monthly-result';
import { useReport } from '../features/use-report';

const DAYS = 30;
const ASSUMED_CMV = 0.35;

export const CostsPage = () => {
  const report = useReport(DAYS);
  const [expenses, setExpenses] = useState<Expense[] | null>(null);
  const { pending, run } = useAction();
  const [analyzing, setAnalyzing] = useState(false);

  const refresh = useCallback(async () => setExpenses(await fetchExpenses()), []);

  useEffect(() => {
    void refresh().catch(() => undefined);
  }, [refresh]);

  if (!report || !expenses) return <Skeleton shape="metrics" />;

  const change = (mutation: () => Promise<unknown>) =>
    run(async () => {
      await mutation();
      await refresh();
    });

  const measured = report.costedCents > 0;
  const cmvRatio = measured ? report.costCents / report.costedCents : ASSUMED_CMV;
  const result = monthlyResult(report.revenueCents, cmvRatio, expenses);

  return (
    <>
      <h2>Últimos {DAYS} dias</h2>
      <button type="button" className="button" onClick={() => setAnalyzing(true)}>
        Analisar e ver o que fazer
      </button>
      {analyzing && <BusinessReport report={report} expenses={expenses} onClose={() => setAnalyzing(false)} />}
      <div className="metrics">
        <Metric label="Faturamento" value={formatMoney(report.revenueCents)} />
        <Metric label={`Mercadoria (CMV ${Math.round(cmvRatio * 100)}%)`} value={formatMoney(result.goodsCents)} />
        <Metric label="Custos variáveis" value={formatMoney(result.variableCents)} />
        <Metric label="Custos fixos" value={formatMoney(result.fixedCents)} />
        <div className={result.profitCents >= 0 ? 'health-ok result' : 'health-danger result'}>
          <Metric label={result.profitCents >= 0 ? 'Sobrou' : 'Faltou'} value={formatMoney(Math.abs(result.profitCents))} />
        </div>
        <Metric
          label="Ponto de equilíbrio"
          value={!result.fixedCents ? '–' : result.breakEvenCents === null ? 'Não empata' : formatMoney(result.breakEvenCents)}
        />
      </div>
      <p className="muted">
        Ponto de equilíbrio é quanto você precisa faturar no mês para pagar tudo, sem lucro nem prejuízo
        {result.fixedCents > 0 && result.breakEvenCents !== null && `: cerca de ${formatMoney(Math.round(result.breakEvenCents / DAYS))} por dia`}.
      </p>
      {!expenses.length && <p className="error">Lance seus custos abaixo: enquanto isso, o que sobrou só desconta a mercadoria.</p>}
      {!measured && <p className="error">Nenhuma venda tem custo cadastrado: o CMV de 35% é uma suposição.</p>}
      {(['fixed', 'variable'] as const).map((kind) => (
        <ExpenseList
          key={kind}
          kind={kind}
          expenses={expenses}
          pending={pending}
          onAdd={(expense) => change(() => addExpense(expense))}
          onRemove={(id) => void change(() => deleteExpense(id))}
        />
      ))}
    </>
  );
};
