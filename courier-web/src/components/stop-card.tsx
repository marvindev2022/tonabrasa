import { FormEvent } from 'react';
import { formatMoney } from '../../../store-web/src/features/money';
import { useAction } from '../../../store-web/src/features/use-action';
import { deliverOrder, reportDeliveryIssue, Stop } from '../features/delivery-api';
import { deliveryError } from '../features/delivery-error';
import { trip } from '../features/format';
import { arrivedLink, googleMapsLink, wazeLink } from '../features/navigation';
import { confirmDialog } from '../../../store-web/src/features/dialogs';

interface StopCardProps {
  stop: Stop;
  position: number;
  onDelivered: () => Promise<void>;
}

export const StopCard = ({ stop, position, onDelivered }: StopCardProps) => {
  const { pending, run } = useAction();
  const waiting = stop.status === 'ready';
  const done = !waiting && (stop.status !== 'out_for_delivery' || Boolean(stop.deliveryIssue));

  const deliver = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void run(async () => {
      await deliverOrder(stop.id, String(data.get('code')), stop.payOnReceipt ? String(data.get('payment')) : null).catch(
        (error: unknown) => {
          throw deliveryError(error);
        },
      );
      await onDelivered();
    }, 'Entrega concluída.');
  };

  const report = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const reason = String(new FormData(event.currentTarget).get('reason'));
    if (!(await confirmDialog(`Avisar a loja que o pedido #${stop.number} não foi entregue?`, 'Avisar a loja'))) return;
    void run(async () => {
      await reportDeliveryIssue(stop.id, reason).catch((error: unknown) => {
        throw deliveryError(error);
      });
      await onDelivered();
    }, 'Loja avisada.');
  };

  return (
    <article className={done ? 'panel stop done' : 'panel stop'}>
      <h2>
        {position}. #{stop.number} · {stop.customerName}
      </h2>
      <p>{stop.address}</p>
      <p className="line-row">
        <span className="muted">{trip(stop.distanceMeters, stop.durationSeconds)} da loja</span>
        <strong>{formatMoney(stop.earningCents)}</strong>
      </p>
      {waiting && (
        <p>
          Retire na loja mostrando o código <strong className="amount">{stop.pickupCode}</strong>
        </p>
      )}
      {stop.observation && <p className="muted">Obs.: {stop.observation}</p>}
      {done && (
        <p className="muted">
          {stop.status === 'completed' ? 'Entregue' : stop.deliveryIssue ? `Não entregue: ${stop.deliveryIssue}` : 'Encerrado pela loja'}
        </p>
      )}
      {!done && (
          <p className="stop-links">
            <a href={wazeLink(stop)} target="_blank" rel="noreferrer">
              Waze
            </a>
            <a href={googleMapsLink(stop)} target="_blank" rel="noreferrer">
              Google Maps
            </a>
            <a href={`tel:${stop.customerPhone}`}>Ligar</a>
            {!waiting && (
              <a href={arrivedLink(stop)} target="_blank" rel="noreferrer">
                Cheguei
              </a>
            )}
          </p>
      )}
      {!done && !waiting && (
        <>
          <form className="item-form" onSubmit={deliver}>
            {stop.payOnReceipt ? (
              <label className="field">
                Receber {formatMoney(stop.totalCents)} em
                <select name="payment">
                  <option value="cash">Dinheiro</option>
                  <option value="pix">Pix</option>
                  <option value="debit">Débito</option>
                  <option value="credit">Crédito</option>
                </select>
              </label>
            ) : (
              <p className="success">Já pago</p>
            )}
            <label className="field">
              Código do cliente
              <input name="code" inputMode="numeric" pattern="\d{4}" maxLength={4} required autoComplete="off" />
            </label>
            <button type="submit" className="button" disabled={pending}>
              Confirmar entrega
            </button>
          </form>
          <details>
            <summary>Não consegui entregar</summary>
            <form className="item-form" onSubmit={report}>
              <label className="field">
                Motivo
                <select name="reason">
                  <option>Cliente não atendeu</option>
                  <option>Endereço não encontrado</option>
                  <option>Cliente recusou o pedido</option>
                  <option>Sem pagamento</option>
                  <option>Problema com a moto</option>
                </select>
              </label>
              <button type="submit" className="button secondary" disabled={pending}>
                Avisar a loja
              </button>
            </form>
          </details>
        </>
      )}
    </article>
  );
};
