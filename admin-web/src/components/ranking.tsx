import { formatMoney } from '../../../store-web/src/features/money';
import { Total } from '../features/management-api';

interface RankingProps {
  title: string;
  totals: Total[];
  labels?: Record<string, string>;
}

export const Ranking = ({ title, totals, labels }: RankingProps) => {
  const highest = Math.max(1, ...totals.map((total) => total.revenueCents));
  return (
    <section className="panel" aria-label={title}>
      <h2>{title}</h2>
      {totals.length === 0 && <p className="muted">Sem vendas no período.</p>}
      {totals.map((total) => (
        <div className="rank" key={total.key}>
          <p className="line-row">
            <span>{labels?.[total.key] ?? total.key}</span>
            <span>
              {total.quantity} · <b>{formatMoney(total.revenueCents)}</b>
            </span>
          </p>
          <span className="rank-bar" style={{ width: `${(total.revenueCents / highest) * 100}%` }} />
        </div>
      ))}
    </section>
  );
};
