import { useEffect, useState } from 'react';
import { formatMoney } from '../../../store-web/src/features/money';
import { Cash, fetchCash } from '../features/cash-api';
import { StoreOrder } from '../features/orders-api';
import { Metric } from './metric';

const stages: [string, string[]][] = [
  ['Novos', ['pending_payment', 'received', 'paid']],
  ['Em preparo', ['preparing']],
  ['Prontos', ['ready']],
  ['Em entrega', ['out_for_delivery']],
];

export const LiveBoard = ({ orders }: { orders: StoreOrder[] }) => {
  const [cash, setCash] = useState<Cash | null>(null);

  useEffect(() => {
    fetchCash().then(setCash, () => undefined);
  }, []);

  return (
    <section aria-label="Agora">
      <h2>Agora</h2>
      <div className="metrics">
        {stages.map(([label, statuses]) => (
          <Metric key={label} label={label} value={String(orders.filter((order) => statuses.includes(order.status)).length)} />
        ))}
        {cash && <Metric label="Caixa" value={cash.current ? formatMoney(cash.current.expectedCents) : 'Fechado'} />}
      </div>
    </section>
  );
};
