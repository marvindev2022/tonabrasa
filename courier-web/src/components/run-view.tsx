import { formatMoney } from '../../../store-web/src/features/money';
import { Run } from '../features/delivery-api';
import { trip } from '../features/format';
import { googleMapsLink } from '../features/navigation';
import { StopCard } from './stop-card';

export const RunView = ({ run, onChange }: { run: Run; onChange: () => Promise<void> }) => {
  const next = run.orders.find(({ status, deliveryIssue }) => ['ready', 'out_for_delivery'].includes(status) && !deliveryIssue);

  return (
  <>
    <section className="panel">
      <strong className="amount">{formatMoney(run.feeShareCents + run.fuelCents)}</strong>
      <span className="muted">
        {formatMoney(run.feeShareCents)} das taxas + {formatMoney(run.fuelCents)} de combustível
      </span>
      <p className="line-row">
        <span>
          {run.orders.filter(({ status }) => status === 'completed').length} de {run.orders.length} entregues
        </span>
        <strong>{trip(run.distanceMeters, run.durationSeconds)}</strong>
      </p>
    </section>
    {next && (
      <a className="button" href={googleMapsLink(next)} target="_blank" rel="noreferrer">
        Seguir para o pedido #{next.number}
      </a>
    )}
    {run.orders.map((stop, index) => (
      <StopCard key={stop.id} stop={stop} position={index + 1} onDelivered={onChange} />
    ))}
  </>
  );
};
