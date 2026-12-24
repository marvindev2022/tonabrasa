import { useState } from 'react';
import { collectsPayment, stepsOf } from '../features/order-board';
import { whatsappLink } from '../features/whatsapp';
import { formatMoney, formatPrice } from '../../../store-web/src/features/money';
import { statusLabels } from '../../../store-web/src/features/order-status';
import { Completion, PaymentMethod, paymentLabels, StoreOrder } from '../features/orders-api';

export const actionLabels: Record<string, string> = {
  paid: 'Confirmar pagamento',
  preparing: 'Aceitar pedido',
  ready: 'Marcar pronto',
  out_for_delivery: 'Saiu para entrega',
  completed: 'Concluir',
  cancelled: 'Recusar pedido',
};

const time = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

interface StoreOrderCardProps {
  order: StoreOrder;
  pending: boolean;
  canSkipCode: boolean;
  onAdvance: (status: string, completion: Completion) => void;
}

export const StoreOrderCard = ({ order, pending, canSkipCode, onAdvance }: StoreOrderCardProps) => {
  const [payment, setPayment] = useState<PaymentMethod | ''>('');
  const print = (article: HTMLElement | null) => {
    article?.classList.add('printing');
    window.print();
    article?.classList.remove('printing');
  };
  const [code, setCode] = useState('');
  const collects = (status: string) => collectsPayment(order, status);
  const asksPickup = (status: string) => status === 'out_for_delivery' && order.needsPickupCode;
  const asksCode = (status: string) => (status === 'completed' && order.needsCode) || asksPickup(status);
  const paymentOf = (status: string) => (collects(status) ? payment || null : null);
  const blocked = (status: string) =>
    (collects(status) && !payment) || (asksCode(status) && code.length !== 4) || (asksPickup(status) && !order.hasCourier);
  return (
  <article className="panel" aria-label={`Pedido ${order.number}`}>
    <h3>
      Pedido {order.number}
      <span className="badge">{statusLabels[order.status] ?? order.status}</span>
    </h3>
    {order.status !== 'cancelled' && (
      <ol className="steps">
        {stepsOf(order).map((step) => (
          <li key={step.title} data-reached={step.reached || undefined} aria-current={step.current ? 'step' : undefined}>
            {step.title}
          </li>
        ))}
      </ol>
    )}
    <p className="muted">
      {time.format(new Date(order.createdAt))} · {order.fulfillment === 'delivery' ? 'Entrega' : 'Retirada'}
    </p>
    <p>
      {order.customerName} · <a href={`tel:${order.customerPhone}`}>{order.customerPhone}</a>
    </p>
    {order.address && <p className="muted">{order.address}</p>}
    {order.deliveryIssue && order.status === 'out_for_delivery' && (
      <p className="error">Motoboy não entregou: {order.deliveryIssue}</p>
    )}
    <ul className="order-items">
      {order.items.map((item) => (
        <li className="line-row" key={item.productId}>
          <span>
            <strong>{item.quantity}×</strong> {item.productName}
            {item.notes && <small> com {item.notes}</small>}
            {item.observation && (
              <span className="observation">
                <span className="special">Especial</span> {item.observation}
              </span>
            )}
          </span>
          <span>{formatPrice(item.unitPriceCents * item.quantity)}</span>
        </li>
      ))}
    </ul>
    {order.observation && (
      <p className="observation">
        <span className="special">Pedido</span> {order.observation}
      </p>
    )}
    {order.deliveryFeeCents > 0 && <p className="muted">Taxa de entrega {formatMoney(order.deliveryFeeCents)}</p>}
    {order.discountCents > 0 && <p className="success">{order.couponCode ? `Cupom ${order.couponCode}` : 'Desconto fidelidade'} - {formatMoney(order.discountCents)}</p>}
    {order.payOnReceipt && <p className="badge">Paga na {order.fulfillment === 'delivery' ? 'entrega' : 'retirada'}</p>}
    <p className="total">
      <span>Total</span>
      <strong>{formatMoney(order.totalCents)}</strong>
    </p>
    {order.nextStatuses.some(collects) && (
      <label className="field">
        Recebido em
        <select value={payment} onChange={(event) => setPayment(event.target.value as PaymentMethod)}>
          <option value="" disabled>
            Escolha como recebeu
          </option>
          {(['pix', 'cash', 'debit', 'credit'] as const).map((key) => (
            <option key={key} value={key}>
              {paymentLabels[key]}
            </option>
          ))}
        </select>
      </label>
    )}
    {order.nextStatuses.some(asksCode) && (
      <label className="field">
        {order.nextStatuses.some(asksPickup) ? 'Código de retirada do motoboy' : 'Código informado pelo cliente'}
        <input
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
        />
      </label>
    )}
    {order.nextStatuses.some(asksPickup) && !order.hasCourier && (
      <>
        <p className="muted">Aguardando um motoboy aceitar a entrega no app.</p>
        <button
          type="button"
          className="button secondary"
          disabled={pending}
          onClick={() => onAdvance('out_for_delivery', { paymentMethod: null, byStore: true })}
        >
          Entrega pela loja
        </button>
      </>
    )}
    {order.needsCode && order.status === 'completed' && (
      <p className={order.codeConfirmed ? 'success' : 'error'}>
        {order.codeConfirmed ? `${order.fulfillment === 'delivery' ? 'Entrega' : 'Retirada'} confirmada com o código do cliente.` : 'Concluído sem o código do cliente.'}
      </p>
    )}
    <div className="order-tools">
      <a className="link" href={whatsappLink(order)} target="_blank" rel="noreferrer">
        Avisar no WhatsApp
      </a>
      <button type="button" className="link" onClick={(event) => print(event.currentTarget.closest('article'))}>
        Imprimir
      </button>
    </div>
    {order.nextStatuses.map((status) => (
      <button
        key={status}
        type="button"
        className={status === 'cancelled' ? 'link' : 'button'}
        disabled={pending || blocked(status)}
        onClick={() =>
          onAdvance(status, { paymentMethod: paymentOf(status), code: asksCode(status) ? code : undefined })
        }
      >
        {actionLabels[status]}
      </button>
    ))}
    {canSkipCode && order.nextStatuses.some(asksCode) && (
      <button
        type="button"
        className="link"
        disabled={pending || (collects('completed') && !payment)}
        onClick={() => onAdvance('completed', { paymentMethod: paymentOf('completed'), withoutCode: true })}
      >
        Concluir sem código
      </button>
    )}
  </article>
  );
};
