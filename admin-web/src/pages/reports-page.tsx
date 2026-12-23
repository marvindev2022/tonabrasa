import { Skeleton } from '../../../store-web/src/components/skeleton';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import { formatMoney } from '../../../store-web/src/features/money';
import { ChartPanel } from '../components/chart-panel';
import { Metric } from '../components/metric';
import { PeriodPicker } from '../components/period-picker';
import RevenueComparison from '../components/revenue-comparison';
import { axis, BRAND, GRID, money, shortMoney, tooltip } from '../features/chart-theme';
import { byHourOfDay, byWeekday } from '../features/report-series';
import { useComparedReport } from '../features/use-compared-report';

const grid = <CartesianGrid stroke={GRID} vertical={false} />;

export const ReportsPage = () => {
  const [days, setDays] = useState(30);
  const compared = useComparedReport(days);

  if (!compared) return <Skeleton shape="metrics" />;

  const { report, series, delta } = compared;
  const empty = report.orders === 0;

  return (
    <>
      <PeriodPicker days={days} onChange={setDays} />
      <div className="metrics">
        <Metric label="Faturamento" value={formatMoney(report.revenueCents)} delta={delta.revenue} />
        <Metric label="Vendas" value={String(report.orders)} delta={delta.orders} />
        <Metric label="Ticket médio" value={formatMoney(report.averageCents)} delta={delta.average} />
      </div>
      {days > 1 && <RevenueComparison series={series} empty={empty} />}
      <div className="columns">
        <ChartPanel title="Vendas por horário" empty={empty}>
          <BarChart data={byHourOfDay(report.byHour)}>
            {grid}
            <XAxis dataKey="label" {...axis} />
            <YAxis {...axis} width={32} allowDecimals={false} />
            <Tooltip {...tooltip} />
            <Bar dataKey="quantity" name="Vendas" fill={BRAND} radius={[4, 4, 0, 0]} maxBarSize={32} />
          </BarChart>
        </ChartPanel>
        <ChartPanel title="Faturamento por dia da semana" empty={empty}>
          <BarChart data={byWeekday(report.byDay)}>
            {grid}
            <XAxis dataKey="label" {...axis} />
            <YAxis {...axis} width={64} tickFormatter={shortMoney} />
            <Tooltip {...tooltip} formatter={money} />
            <Bar dataKey="revenueCents" name="Faturamento" fill={BRAND} radius={[4, 4, 0, 0]} maxBarSize={32} />
          </BarChart>
        </ChartPanel>
      </div>
      <ChartPanel title="10 produtos que mais faturam" height={360} empty={empty}>
        <BarChart data={report.products.slice(0, 10)} layout="vertical">
          <CartesianGrid stroke={GRID} horizontal={false} />
          <XAxis type="number" {...axis} tickFormatter={shortMoney} />
          <YAxis type="category" dataKey="key" {...axis} width={140} />
          <Tooltip {...tooltip} formatter={money} />
          <Bar dataKey="revenueCents" name="Faturamento" fill={BRAND} radius={[0, 4, 4, 0]} maxBarSize={22} />
        </BarChart>
      </ChartPanel>
    </>
  );
};
