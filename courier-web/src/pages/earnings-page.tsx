import { formatMoney } from '../../../store-web/src/features/money';
import { Metric } from '../components/metric';
import { PeriodSwitch } from '../components/period-switch';
import { byDay, totalsOf } from '../features/earnings';
import { km } from '../features/format';
import { useRuns } from '../features/use-runs';

export const EarningsPage = () => {
  const { days, setDays, runs } = useRuns();
  const total = totalsOf(runs ?? []);
  const chart = byDay(runs ?? []);
  const highest = Math.max(...chart.map(({ cents }) => cents), 1);

  return (
    <>
      <PeriodSwitch days={days} onChange={setDays} />
      <div className="panel">
        <span className="muted">Você ganhou</span>
        <strong className="amount">{formatMoney(total.earnedCents)}</strong>
      </div>
      <div className="metrics">
        <Metric value={total.deliveries} label="entregas" />
        <Metric value={km(total.meters)} label="rodados" />
        <Metric value={`${total.minutes} min`} label="em rota" />
      </div>
      <div className="panel chart" aria-label="Ganhos por dia">
        {chart.length === 0 && <p className="muted">O gráfico aparece depois da primeira rota concluída.</p>}
        {chart.map(({ day, cents }) => (
          <div key={day}>
            <span className="muted">{formatMoney(cents)}</span>
            <i style={{ height: `${(cents / highest) * 120}px` }} />
            <span className="muted">{day}</span>
          </div>
        ))}
      </div>
    </>
  );
};
