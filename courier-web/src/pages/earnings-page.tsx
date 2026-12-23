import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import { axis, BRAND, GRID, money, MUTED, shortMoney, tooltip } from '../../../admin-web/src/features/chart-theme';
import { formatMoney } from '../../../store-web/src/features/money';
import { ChartPanel } from '../components/chart-panel';
import { Metric } from '../components/metric';
import { PeriodSwitch } from '../components/period-switch';
import { byDay, byHour, byWeekday, change, ratio, totalsOf } from '../features/earnings';
import { km } from '../features/format';
import { useRuns } from '../features/use-runs';

export const EarningsPage = () => {
  const { days, setDays, runs, previous } = useRuns();
  const list = runs ?? [];
  const total = totalsOf(list);
  const before = totalsOf(previous);
  const empty = list.length === 0;
  const hours = (minutes: number) => `${(minutes / 60).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h`;

  return (
    <>
      <PeriodSwitch days={days} onChange={setDays} />
      <div className="metrics">
        <Metric label="Ganhos" value={formatMoney(total.earnedCents)} delta={change(total.earnedCents, before.earnedCents)} />
        <Metric label="Entregas" value={total.deliveries} delta={change(total.deliveries, before.deliveries)} />
        <Metric label="Km rodados" value={km(total.meters)} delta={change(total.meters, before.meters)} />
        <Metric label="Tempo em rota" value={hours(total.minutes)} delta={change(total.minutes, before.minutes)} />
        <Metric label="Por entrega" value={formatMoney(ratio(total.earnedCents, total.deliveries))} />
        <Metric label="Por km" value={formatMoney(ratio(total.earnedCents * 1000, total.meters))} />
        <Metric label="Por hora em rota" value={formatMoney(ratio(total.earnedCents * 60, total.minutes))} />
        <Metric label="Rotas feitas" value={list.length} />
      </div>
      <ChartPanel title="Ganhos por dia" empty={empty}>
        <BarChart data={byDay(list)}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="day" {...axis} />
          <YAxis tickFormatter={shortMoney} width={64} {...axis} />
          <Tooltip formatter={money} {...tooltip} />
          <Legend />
          <Bar dataKey="fee" name="Taxas" stackId="day" fill={BRAND} />
          <Bar dataKey="fuel" name="Combustível" stackId="day" fill={MUTED} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartPanel>
      <div className="columns even">
        <ChartPanel title="Entregas por horário" empty={empty}>
          <BarChart data={byHour(list)}>
            <XAxis dataKey="hour" {...axis} />
            <YAxis allowDecimals={false} width={32} {...axis} />
            <Tooltip {...tooltip} />
            <Bar dataKey="deliveries" name="Entregas" fill={BRAND} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartPanel>
        <ChartPanel title="Ganhos por dia da semana" empty={empty}>
          <BarChart data={byWeekday(list)}>
            <XAxis dataKey="weekday" {...axis} />
            <YAxis tickFormatter={shortMoney} width={64} {...axis} />
            <Tooltip formatter={money} {...tooltip} />
            <Bar dataKey="cents" name="Ganhos" fill={BRAND} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartPanel>
      </div>
    </>
  );
};
