import { Skeleton } from '../../../store-web/src/components/skeleton';
import { useState } from 'react';
import { formatMoney } from '../../../store-web/src/features/money';
import { statusLabels } from '../../../store-web/src/features/order-status';
import { channelLabels, paymentLabels, StoreOrder } from '../features/orders-api';

const NOT_SOLD = ['pending_payment', 'received', 'cancelled'];
const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export const SalesPage = ({ orders }: { orders: StoreOrder[] | null }) => {
  const [channel, setChannel] = useState('all');
  const sales = orders?.filter(
    (order) =>
      !NOT_SOLD.includes(order.status) &&
      (!order.payOnReceipt || order.status === 'completed') &&
      (channel === 'all' || order.channel === channel),
  );

  return (
    <section className="panel" aria-label="Vendas">
      <h2>Vendas</h2>
      <div className="chips" role="group" aria-label="Origem">
        {Object.entries({ all: 'Todas', ...channelLabels }).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={channel === key} onClick={() => setChannel(key)}>
            {label}
          </button>
        ))}
      </div>
      {!sales && <Skeleton />}
      {sales?.length === 0 && <p className="muted">Nenhuma venda ainda.</p>}
      {sales?.map((sale) => (
        <details className="sale" key={sale.id}>
          <summary>
            <span>
              #{sale.number} · {dateTime.format(new Date(sale.createdAt))} · {channelLabels[sale.channel]}
            </span>
            <b>{formatMoney(sale.totalCents)}</b>
          </summary>
          <p className="muted">
            {sale.customerName || 'Consumidor'} · {paymentLabels[sale.paymentMethod ?? 'unknown']} ·{' '}
            {statusLabels[sale.status]}
          </p>
          {sale.items.map((item) => (
            <p className="line-row" key={item.productId}>
              <span>
                {item.quantity}× {item.productName}
              </span>
              <span>{formatMoney(item.quantity * item.unitPriceCents)}</span>
            </p>
          ))}
        </details>
      ))}
    </section>
  );
};
