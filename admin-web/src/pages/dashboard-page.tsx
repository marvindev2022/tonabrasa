import { showToast } from '../../../store-web/src/features/toast';
import { Skeleton } from '../../../store-web/src/components/skeleton';
import { lazy, Suspense, useState } from 'react';
import { formatMoney } from '../../../store-web/src/features/money';
import { PeriodPicker } from '../components/period-picker';
import { Ranking } from '../components/ranking';
import { LiveBoard } from '../components/live-board';
import { Metric } from '../components/metric';
import { Product } from '../features/catalog-api';
import { channelLabels, fetchSales, paymentLabels, StoreOrder } from '../features/orders-api';
import { downloadCsv, salesCsv } from '../features/sales-csv';
import { isLow } from '../features/stock';
import { useCatalog } from '../features/use-catalog';
import { useComparedReport } from '../features/use-compared-report';

const RevenueComparison = lazy(() => import('../components/revenue-comparison'));

const fulfillmentLabels: Record<string, string> = { delivery: 'Entrega', pickup: 'Retirada', counter: 'Balcão' };

const stockAlerts = (products: Product[]) =>
  products.filter((product) => !product.comboItems.length && (isLow(product) || product.paused));

export const DashboardPage = ({ orders }: { orders: StoreOrder[] | null }) => {
  const [days, setDays] = useState(7);
  const compared = useComparedReport(days);
  const { catalog } = useCatalog();
  const alerts = stockAlerts(catalog?.products ?? []);

  const exportSales = () =>
    void fetchSales(days).then(
      (sales) => downloadCsv(`vendas-${days}-dias.csv`, salesCsv(sales)),
      () => showToast('error', 'Não foi possível exportar.'),
    );

  const report = compared?.report;
  const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : '—');

  return (
    <>
      {orders && <LiveBoard orders={orders} />}
      <PeriodPicker days={days} onChange={setDays} />
      <button type="button" className="link export" onClick={exportSales}>
        Exportar vendas (planilha)
      </button>
      {!compared && <Skeleton shape="metrics" />}
      {compared && report && (
        <>
          <div className="metrics">
            <Metric label="Receita" value={formatMoney(report.revenueCents)} delta={compared.delta.revenue} />
            <Metric label="Vendas" value={String(report.orders)} delta={compared.delta.orders} />
            <Metric label="Ticket médio" value={formatMoney(report.averageCents)} delta={compared.delta.average} />
            <Metric label="Lucro bruto" value={report.costedCents ? formatMoney(report.profitCents) : '—'} />
            <Metric label="Custo dos produtos" value={report.costedCents ? formatMoney(report.costCents) : '—'} />
            <Metric label="Margem" value={percent(report.profitCents, report.costedCents)} />
            <Metric label="Cancelados" value={String(report.cancelled)} />
            <Metric label="Descontos dados" value={formatMoney(report.discountCents)} />
            <Metric label="Taxas de entrega" value={formatMoney(report.deliveryFeeCents)} />
            <Metric label="Clientes do site" value={String(report.customers)} />
            <Metric label="Voltaram a pedir" value={percent(report.returningCustomers, report.customers)} />
          </div>
          {report.uncostedCents > 0 && (
            <p className="muted">
              {formatMoney(report.uncostedCents)} em vendas sem custo cadastrado ficaram fora do lucro. Informe o
              custo em Cardápio → Editar.
            </p>
          )}
          {days > 1 && (
            <Suspense fallback={<Skeleton shape="metrics" />}>
              <RevenueComparison series={compared.series} empty={report.orders === 0} />
            </Suspense>
          )}
          <div className="columns even">
            <Ranking title="Mais vendidos" totals={report.products.slice(0, 5)} />
            <Ranking title="Onde vendeu" totals={report.channels} labels={channelLabels} />
            <Ranking title="Formas de pagamento" totals={report.payments} labels={paymentLabels} />
            <Ranking title="Entrega, retirada e balcão" totals={report.fulfillments} labels={fulfillmentLabels} />
            <Ranking title="Bairros que mais pedem" totals={report.neighborhoods.slice(0, 5)} />
            <section className="panel" aria-label="Atenção no estoque">
              <h2>Atenção no estoque</h2>
              {alerts.length === 0 && <p className="muted">Nada acabando.</p>}
              {alerts.map((product) => (
                <p className="line-row" key={product.id}>
                  <span>{product.name}</span>
                  <b>{product.paused ? 'Pausado' : product.stockQty === 0 ? 'Esgotado' : `Restam ${product.stockQty}`}</b>
                </p>
              ))}
            </section>
          </div>
        </>
      )}
    </>
  );
};
