import { formatMoney } from '../../../store-web/src/features/money';
import { totalsOf } from '../features/earnings';
import { km } from '../features/format';
import { useRuns } from '../features/use-runs';
import { Metric } from './metric';

export const TodaySummary = () => {
  const { runs } = useRuns(1);
  const total = totalsOf(runs ?? []);

  return (
    <div className="metrics">
      <Metric label="Ganhos em 24 h" value={formatMoney(total.earnedCents)} />
      <Metric label="Entregas" value={total.deliveries} />
      <Metric label="Km rodados" value={km(total.meters)} />
      <Metric label="Rotas" value={runs?.length ?? 0} />
    </div>
  );
};
