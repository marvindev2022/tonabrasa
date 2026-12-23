import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { request } from '../../../store-web/src/features/api';
import { formatMoney } from '../../../store-web/src/features/money';
import { analyze, PERIOD_DAYS } from '../features/business-report';
import { Product } from '../features/catalog-api';
import { Expense } from '../features/expense-api';
import { Report } from '../features/management-api';
import { useCatalog } from '../features/use-catalog';
import { Metric } from './metric';

interface BusinessReportProps {
  report: Report;
  expenses: Expense[];
  onClose: () => void;
}

const money = (cents: number | null) => (cents === null ? 'Não empata' : formatMoney(cents));

const useCourierCost = () => {
  const [cents, setCents] = useState<number | null>(null);

  useEffect(() => {
    request<{ courierRuns: { feeShareCents: number; fuelCents: number }[] }>(
      'query ($days: Int!) { courierRuns(days: $days) { feeShareCents fuelCents } }',
      { days: PERIOD_DAYS },
    ).then(
      ({ courierRuns }) => setCents(courierRuns.reduce((sum, run) => sum + run.feeShareCents + run.fuelCents, 0)),
      () => setCents(0),
    );
  }, []);

  return cents;
};

const Content = ({ report, expenses, products, courierCents }: Omit<BusinessReportProps, 'onClose'> & { products: Product[]; courierCents: number }) => {
  const [target, setTarget] = useState(3000);
  const result = analyze({ report, expenses, products, courierCents, targetProfitCents: target * 100 });
  const share = (cents: number) => (result.revenue ? Math.round((cents / result.revenue) * 100) : 0);

  return (
    <>
      <label className="field">
        Quanto você quer que sobre por mês (R$)
        <input type="number" min={0} step={500} value={target} onChange={(event) => setTarget(Number(event.target.value))} />
      </label>

      <section className="panel">
        <h2>O que fazer agora</h2>
        <ol className="actions">
          {result.actions.map((action) => (
            <li key={action.title}>
              <strong>{action.title}</strong>
              <p className="muted">{action.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel">
        <h2>Quanto faturar por dia</h2>
        <div className="metrics">
          <Metric label="Você vende hoje" value={money(result.todayPerDayCents)} />
          <Metric label="Mínimo para empatar" value={money(result.breakEvenPerDayCents)} />
          <Metric label="Para a sua meta" value={money(result.targetPerDayCents)} />
        </div>
        <p className="muted">
          De cada R$ 100 vendidos, R$ {Math.round(result.contribution * 100)} sobram para pagar os custos fixos e virar lucro. No mês,
          você empata em {money(result.breakEvenCents)} e atinge a meta em {money(result.targetCents)}. Conta feita com {PERIOD_DAYS} dias.
        </p>
      </section>

      <section className="panel">
        <h2>Para onde o dinheiro sai</h2>
        <p className="muted">
          Entraram {formatMoney(result.revenue)}. Depois de tudo, {result.profitCents >= 0 ? 'sobraram' : 'faltaram'}{' '}
          {formatMoney(Math.abs(result.profitCents))}, ou {formatMoney(Math.abs(result.perOrderLeftCents))} por pedido.
        </p>
        {result.outflows.map(({ name, cents }) => (
          <div className="rank" key={name}>
            <p className="line-row">
              <span>{name}</span>
              <span>
                {share(cents)}% · <b>{formatMoney(cents)}</b>
              </span>
            </p>
            <span className="rank-bar" style={{ width: `${Math.min(100, share(cents))}%` }} />
          </div>
        ))}
      </section>

      <section className="panel">
        <h2>Quantos itens vender no mês</h2>
        <p className="muted">A meta mantém a mesma proporção do que você já vende. Margem é o que sobra do preço depois do custo do produto.</p>
        <table>
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">Vendeu</th>
              <th scope="col">Meta</th>
              <th scope="col">Margem</th>
              <th scope="col">Receita</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((item) => (
              <tr key={item.name}>
                <th scope="row">{item.name}</th>
                <td>{item.sold}</td>
                <td>{item.goal || '—'}</td>
                <td>{item.margin === null ? 'sem custo' : `${Math.round(item.margin * 100)}%`}</td>
                <td>{formatMoney(item.revenueCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
};

export const BusinessReport = ({ report, expenses, onClose }: BusinessReportProps) => {
  const { catalog } = useCatalog();
  const courierCents = useCourierCost();

  return createPortal(
    <div className="report-overlay" role="dialog" aria-label="Relatório do negócio">
      <div className="report-body">
        <div className="line-row">
          <h1>Relatório dos últimos {PERIOD_DAYS} dias</h1>
          <span className="report-tools">
            <button type="button" className="button secondary" onClick={() => window.print()}>
              Imprimir ou salvar PDF
            </button>
            <button type="button" className="link" onClick={onClose}>
              Fechar
            </button>
          </span>
        </div>
        {catalog && courierCents !== null ? (
          <Content report={report} expenses={expenses} products={catalog.products} courierCents={courierCents} />
        ) : (
          <p className="muted">Analisando…</p>
        )}
      </div>
    </div>,
    document.body,
  );
};
