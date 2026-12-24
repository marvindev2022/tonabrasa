import { useState } from 'react';
import { Skeleton } from '../../../store-web/src/components/skeleton';
import { PeriodPicker } from '../components/period-picker';
import { Ranking } from '../components/ranking';
import { useCatalog } from '../features/use-catalog';
import { useReport } from '../features/use-report';

export const ProductsSoldPage = () => {
  const [days, setDays] = useState(7);
  const [categoryId, setCategoryId] = useState('');
  const report = useReport(days);
  const { catalog } = useCatalog();
  const categoryOf = new Map(catalog?.products.map((product) => [product.name, product.categoryId]));
  const categories = [{ id: '', name: 'Todos' }, ...(catalog?.categories ?? [])];

  return (
    <>
      <PeriodPicker days={days} onChange={setDays} />
      <div className="chips" role="group" aria-label="Seção">
        {categories.map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={categoryId === id} onClick={() => setCategoryId(id)}>
            {name}
          </button>
        ))}
      </div>
      {report ? (
        <Ranking title="Produtos vendidos" totals={report.products.filter(({ key }) => !categoryId || categoryOf.get(key) === categoryId)} />
      ) : (
        <Skeleton />
      )}
    </>
  );
};
