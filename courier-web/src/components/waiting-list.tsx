import { useState } from 'react';
import { formatMoney } from '../../../store-web/src/features/money';
import { useAction } from '../../../store-web/src/features/use-action';
import { startRun, Stop } from '../features/delivery-api';
import { deliveryError } from '../features/delivery-error';
import { trip } from '../features/format';

export const WaitingList = ({ stops, onStart }: { stops: Stop[]; onStart: () => Promise<void> }) => {
  const [skipped, setSkipped] = useState<string[]>([]);
  const { pending, run } = useAction();
  const selected = stops.map(({ id }) => id).filter((id) => !skipped.includes(id));

  if (!stops.length) return <p className="panel muted">Nenhum pedido pronto agora. A lista se atualiza sozinha.</p>;

  const toggle = (id: string) =>
    setSkipped((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));

  const start = () =>
    void run(async () => {
      await startRun(selected).catch((error: unknown) => {
        throw deliveryError(error);
      });
      setSkipped([]);
      await onStart();
    });

  return (
    <>
      <p className="muted">Nova entrega. Desmarque o que não vai nesta saída.</p>
      {stops.map(({ id, number, customerName, address, earningCents, fuelCents, distanceMeters, durationSeconds }) => (
        <label className="panel stop-choice" key={id}>
          <input type="checkbox" checked={selected.includes(id)} onChange={() => toggle(id)} />
          <span>
            <strong className="amount">{formatMoney(earningCents + fuelCents)}</strong>
            <span className="muted">
              {formatMoney(earningCents)} da taxa + {formatMoney(fuelCents)} de combustível
            </span>
            <span>{trip(distanceMeters, durationSeconds)}</span>
            <strong>
              #{number} · {customerName}
            </strong>
            <span className="muted">{address}</span>
          </span>
        </label>
      ))}
      <button type="button" className="button" disabled={pending || !selected.length} onClick={start}>
        Aceitar entrega ({selected.length})
      </button>
    </>
  );
};
