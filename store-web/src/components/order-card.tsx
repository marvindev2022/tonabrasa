import { formatMoney, formatPrice } from '../features/money';
import { statusLabels } from '../features/order-status';
import { Order } from '../features/orders-api';
import { CardPayment } from './card-payment';
import { PixPayment } from './pix-payment';

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const time = new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short' });

interface OrderCardProps {
  order: Order;
  pending: boolean;
  onCancel: () => void;
  onOrderAgain: () => void;
  onRate: (stars: number) => void;
}

export const OrderCard = ({ order, pending, onCancel, onOrderAgain, onRate }: OrderCardProps) => (
  <article className="address">
    <h3>
      Pedido {order.number}
      <span className="badge">{statusLabels[order.status] ?? order.status}</span>
    </h3>
    <p className="muted">
      {dateTime.format(new Date(order.createdAt))} ·{' '}
      {order.fulfillment === 'delivery' ? 'Entrega' : 'Retirada na loja'}
    </p>
    {order.status === 'cancelled' && order.cancelReason && <p className="error">Cancelado pela loja: {order.cancelReason}</p>}
    <ul className="order-items">
      {order.items.map((item) => (
        <li className="line-row" key={item.productId}>
          <span>
            {item.quantity}× {item.productName}
            {item.notes && <small className="muted"> com {item.notes}</small>}
            {item.observation && <small className="observation">{item.observation}</small>}
          </span>
          <span>{formatPrice(item.unitPriceCents * item.quantity)}</span>
        </li>
      ))}
    </ul>
    {order.observation && <p className="observation">{order.observation}</p>}
    {order.address && <p className="muted">{order.address}</p>}
    {order.deliveryFeeCents > 0 && <p className="muted">Entrega {formatMoney(order.deliveryFeeCents)}</p>}
    {order.discountCents > 0 && <p className="success">{order.couponCode ? `Cupom ${order.couponCode}` : 'Desconto fidelidade'} - {formatMoney(order.discountCents)}</p>}
    <p className="total">
      <span>Total</span>
      <strong>{formatMoney(order.totalCents)}</strong>
    </p>
    {order.payOnReceipt && order.status !== 'completed' && order.status !== 'cancelled' && (
      <p className="success">Pagamento na {order.fulfillment === 'delivery' ? 'entrega' : 'retirada'}.</p>
    )}
    {order.deliveryCode && order.status !== 'completed' && order.status !== 'cancelled' && (
      <p className="delivery-code">
        Código de {order.fulfillment === 'delivery' ? 'entrega' : 'retirada'} <strong>{order.deliveryCode}</strong>
        <small>Informe só quando o pedido estiver com você.</small>
      </p>
    )}
    {order.status === 'completed' && order.fulfillment === 'delivery' && (
      <p className="line-row">
        <span>{order.rating ? 'Sua nota da entrega' : 'Avalie a entrega'}</span>
        <span>
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              className="link"
              aria-label={`${star} de 5`}
              disabled={pending || order.rating !== null}
              onClick={() => onRate(star)}
            >
              {star <= (order.rating ?? 0) ? '★' : '☆'}
            </button>
          ))}
        </span>
      </p>
    )}
    {order.status === 'pending_payment' && (
      <>
        <p className="success">Itens reservados até {time.format(new Date(order.expiresAt))}.</p>
        {order.cardAvailable && <CardPayment orderId={order.id} />}
        {order.pixCode && <PixPayment code={order.pixCode} />}
      </>
    )}
    <div className="line-row">
      {order.status === 'pending_payment' || order.status === 'received' ? (
        <button type="button" className="link" disabled={pending} onClick={onCancel}>
          Cancelar pedido
        </button>
      ) : (
        <span />
      )}
      <button type="button" className="link" disabled={pending} onClick={onOrderAgain}>
        Pedir de novo
      </button>
    </div>
  </article>
);
