import { lazy, Suspense, useEffect, useState } from 'react';
import { brand } from '../../../store-web/src/brand';
import { Skeleton } from '../../../store-web/src/components/skeleton';
import { formatMoney } from '../../../store-web/src/features/money';
import { OrderHeatmap } from '../components/order-heatmap';
import { PeriodPicker } from '../components/period-picker';
import { CustomerInsights, CustomerProfile, fetchCustomerInsights } from '../features/customer-api';
import { WEEKDAYS } from '../features/report-series';

const CustomerCharts = lazy(() => import('../components/customer-charts'));

const promoLink = ({ name, phone, favoriteProducts }: CustomerProfile): string => {
  const text = `Olá, ${name}! Aqui é da ${brand.firstName} ${brand.lastName}. Hoje tem promoção, e a gente lembrou que você curte ${favoriteProducts[0]?.name}.`;
  return `https://wa.me/55${phone}?text=${encodeURIComponent(text)}`;
};

export const CustomersPage = () => {
  const [days, setDays] = useState(90);
  const [insights, setInsights] = useState<CustomerInsights | null>(null);

  useEffect(() => {
    void fetchCustomerInsights(days).then(setInsights, () => undefined);
  }, [days]);

  if (!insights) return <Skeleton shape="metrics" />;

  return (
    <>
      <PeriodPicker days={days} onChange={setDays} />
      {insights.customers.length === 0 ? (
        <p className="muted">Nenhuma venda pelo site nesse período.</p>
      ) : (
        <>
          <OrderHeatmap slots={insights.slots} />
          <Suspense fallback={<Skeleton />}>
            <CustomerCharts customers={insights.customers} />
          </Suspense>
          <ul className="customers">
            {insights.customers.map((customer) => (
              <li key={customer.userId} className="row">
                <div className="row-info">
                  <strong>{customer.name}</strong>
                  <span>
                    {customer.orders} {customer.orders === 1 ? 'pedido' : 'pedidos'} · {formatMoney(customer.totalCents)} · média {formatMoney(customer.averageCents)}
                  </span>
                  <span className="muted">
                    Compra mais: {customer.favoriteProducts.map((product) => `${product.quantity}× ${product.name}`).join(', ')}
                  </span>
                  <span className="muted">
                    {WEEKDAYS[customer.favoriteWeekday]} às {customer.favoriteHour}h · {customer.neighborhood ?? 'Retirada'} · último em{' '}
                    {new Date(customer.lastOrderAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                <a className="link" href={promoLink(customer)} target="_blank" rel="noreferrer">
                  Enviar promoção
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
};
