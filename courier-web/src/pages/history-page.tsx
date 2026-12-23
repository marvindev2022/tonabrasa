import { formatMoney } from '../../../store-web/src/features/money';
import { PeriodSwitch } from '../components/period-switch';
import { km } from '../features/format';
import { useRuns } from '../features/use-runs';

export const HistoryPage = () => {
  const { days, setDays, runs } = useRuns();

  return (
    <>
      <PeriodSwitch days={days} onChange={setDays} />
      {runs?.length === 0 && <p className="muted">Nenhuma rota concluída no período.</p>}
      {runs?.map((run) => (
        <p className="panel line-row" key={run.id}>
          <span>
            {new Date(run.finishedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
            <br />
            <span className="muted">
              Pedidos {run.orderNumbers.map((number) => `#${number}`).join(', ') || '—'} · {km(run.distanceMeters ?? 0)} ·{' '}
              {run.minutes} min
            </span>
          </span>
          <strong>{formatMoney(run.feeShareCents + run.fuelCents)}</strong>
        </p>
      ))}
    </>
  );
};
