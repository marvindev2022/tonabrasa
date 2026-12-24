import { Fragment, useState } from 'react';
import { formatMoney } from '../../../store-web/src/features/money';
import { statusLabels } from '../../../store-web/src/features/order-status';
import { channelLabels, paymentLabels, StoreOrder } from '../features/orders-api';

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export const SalesTable = ({ sales }: { sales: StoreOrder[] }) => {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="sales-table">
      <table>
        <thead>
          <tr>
            {['Pedido', 'Data', 'Cliente', 'Origem', 'Pagamento', 'Status', 'Total'].map((title) => (
              <th key={title}>{title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sales.map((sale) => (
            <Fragment key={sale.id}>
              <tr>
                <td>
                  <button type="button" className="link" aria-expanded={openId === sale.id} onClick={() => setOpenId(openId === sale.id ? null : sale.id)}>
                    #{sale.number}
                  </button>
                </td>
                <td>{dateTime.format(new Date(sale.createdAt))}</td>
                <td>{sale.customerName || 'Consumidor'}</td>
                <td>{channelLabels[sale.channel]}</td>
                <td>{paymentLabels[sale.paymentMethod ?? 'unknown']}</td>
                <td>{statusLabels[sale.status]}</td>
                <td>{formatMoney(sale.totalCents)}</td>
              </tr>
              {openId === sale.id && (
                <tr>
                  <td colSpan={7} className="sale-items">
                    {sale.items.map((item, index) => (
                      <p key={index}>
                        {item.quantity}× {item.productName}: {formatMoney(item.quantity * item.unitPriceCents)}
                      </p>
                    ))}
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
};
