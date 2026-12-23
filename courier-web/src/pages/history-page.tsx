import { formatMoney } from '../../../store-web/src/features/money';
import { PeriodSwitch } from '../components/period-switch';
import { dayOf, earnedBy, totalsOf } from '../features/earnings';
import { km } from '../features/format';
import { useRuns } from '../features/use-runs';

const time = (date: string) => new Date(date).toLocaleTimeString('pt-BR', { timeStyle: 'short' });

export const HistoryPage = () => {
  const { days, setDays, runs } = useRuns();
  const dates = [...new Set((runs ?? []).map(dayOf))];

  return (
    <>
      <PeriodSwitch days={days} onChange={setDays} />
      {runs?.length === 0 && <p className="muted">Nenhuma rota concluída no período.</p>}
      {dates.map((date) => {
        const ofDay = runs!.filter((run) => dayOf(run) === date);
        const total = totalsOf(ofDay);
        return (
          <details className="panel" key={date} open={date === dates[0]}>
            <summary className="line-row">
              <span>
                <strong>{date}</strong> · {total.deliveries} entregas · {km(total.meters)}
              </span>
              <strong>{formatMoney(total.earnedCents)}</strong>
            </summary>
            {ofDay.map((run) => (
              <p className="line-row" key={run.id}>
                <span>
                  {time(run.finishedAt)}
                  <span className="muted">
                    {' '}
                    · pedidos {run.orderNumbers.map((number) => `#${number}`).join(', ') || '—'} ·{' '}
                    {km(run.distanceMeters ?? 0)} · {run.minutes} min
                  </span>
                </span>
                <span>{formatMoney(earnedBy(run))}</span>
              </p>
            ))}
          </details>
        );
      })}
    </>
  );
};
