import { Skeleton } from '../../../store-web/src/components/skeleton';
import { useState } from 'react';
import { PeriodPicker } from '../components/period-picker';
import { Ranking } from '../components/ranking';
import { useReport } from '../features/use-report';

export const ProductsSoldPage = () => {
  const [days, setDays] = useState(7);
  const report = useReport(days);

  return (
    <>
      <PeriodPicker days={days} onChange={setDays} />
      {report ? <Ranking title="Produtos vendidos" totals={report.products} /> : <Skeleton />}
    </>
  );
};
