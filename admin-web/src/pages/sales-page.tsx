import { useEffect, useState } from 'react';
import { Skeleton } from '../../../store-web/src/components/skeleton';
import { formatMoney } from '../../../store-web/src/features/money';
import { showToast } from '../../../store-web/src/features/toast';
import { PeriodPicker } from '../components/period-picker';
import { SalesTable } from '../components/sales-table';
import { channelLabels, fetchSales, paymentLabels, StoreOrder } from '../features/orders-api';
import { filterSales, noFilters, PAGE_SIZE, SalesFilters } from '../features/sales-filter';

const fulfillmentLabels = { delivery: 'Entrega', pickup: 'Retirada' };

const selects = [
  { key: 'channel', label: 'Origem', options: channelLabels },
  { key: 'payment', label: 'Pagamento', options: paymentLabels },
  { key: 'fulfillment', label: 'Tipo', options: fulfillmentLabels },
] as const;

export const SalesPage = () => {
  const [days, setDays] = useState(7);
  const [sales, setSales] = useState<StoreOrder[] | null>(null);
  const [filters, setFilters] = useState(noFilters);
  const [page, setPage] = useState(0);

  useEffect(() => {
    let current = true;
    setSales(null);
    fetchSales(days).then(
      (found) => current && setSales(found),
      () => showToast('error', 'Não foi possível carregar as vendas.'),
    );
    return () => {
      current = false;
    };
  }, [days]);

  const filter = (patch: Partial<SalesFilters>) => {
    setFilters({ ...filters, ...patch });
    setPage(0);
  };

  const found = filterSales(sales ?? [], filters);
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const total = found.reduce((sum, sale) => sum + sale.totalCents, 0);

  return (
    <section className="panel" aria-label="Vendas">
      <h2>Vendas</h2>
      <PeriodPicker
        days={days}
        onChange={(next) => {
          setDays(next);
          setPage(0);
        }}
      />
      <div className="sales-filters">
        <input type="search" aria-label="Buscar" placeholder="Número ou cliente" value={filters.search} onChange={(event) => filter({ search: event.target.value })} />
        {selects.map(({ key, label, options }) => (
          <select key={key} aria-label={label} value={filters[key]} onChange={(event) => filter({ [key]: event.target.value })}>
            <option value="">{label}: todos</option>
            {Object.entries(options).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        ))}
      </div>
      {!sales && <Skeleton />}
      {sales && found.length === 0 && <p className="muted">Nenhuma venda encontrada.</p>}
      {found.length > 0 && (
        <>
          <p className="muted">
            {found.length} vendas · {formatMoney(total)}
          </p>
          <SalesTable sales={found.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)} />
          <div className="pager">
            <button type="button" className="move" aria-label="Página anterior" disabled={page === 0} onClick={() => setPage(page - 1)}>
              ‹
            </button>
            <span>
              {page + 1} de {pages}
            </span>
            <button type="button" className="move" aria-label="Próxima página" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>
              ›
            </button>
          </div>
        </>
      )}
    </section>
  );
};
