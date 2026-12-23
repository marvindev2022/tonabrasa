import { formatMoney } from '../../../store-web/src/features/money';
import { waitingFor } from '../features/order-board';
import { isSpecial } from '../features/special-order';
import { StoreOrder } from '../features/orders-api';
import { actionLabels } from './store-order';

interface OrderTileProps {
  order: StoreOrder;
  pending: boolean;
  onOpen: () => void;
  onAdvance: (status: string) => void;
}

export const OrderTile = ({ order, pending, onOpen, onAdvance }: OrderTileProps) => {
  const next = order.nextStatuses.find((status) => status !== 'cancelled');

  return (
    <article
      className="order-tile"
      aria-label={`Pedido ${order.number}`}
      draggable={Boolean(next) && !pending}
      onDragStart={(event) => event.dataTransfer.setData('text/plain', order.id)}
    >
      <button type="button" className="order-summary" onClick={onOpen}>
        <span className="line-row">
          <b>Pedido {order.number}</b>
          {next && <small>{waitingFor(order.createdAt)}</small>}
        </span>
        <span>{order.customerName}</span>
        {isSpecial(order) && <span className="special">Especial</span>}
        <small>{order.items.map((item) => `${item.quantity}× ${item.productName}`).join(', ')}</small>
        <span className="line-row">
          <small>
            {order.fulfillment === 'delivery' ? 'Entrega' : 'Retirada'}
            {next && order.payOnReceipt && ' · a receber'}
            {order.status === 'pending_payment' && ' · aguarda pagamento'}
          </small>
          <strong>{formatMoney(order.totalCents)}</strong>
        </span>
      </button>
      {next && (
        <button type="button" className="button" disabled={pending} onClick={() => onAdvance(next)}>
          {actionLabels[next]}
        </button>
      )}
      {order.nextStatuses.includes('cancelled') && (
        <button type="button" className="link" disabled={pending} onClick={() => onAdvance('cancelled')}>
          {actionLabels.cancelled}
        </button>
      )}
    </article>
  );
};
