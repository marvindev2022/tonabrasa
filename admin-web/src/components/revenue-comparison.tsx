import { Area, CartesianGrid, ComposedChart, Legend, Line, Tooltip, XAxis, YAxis } from 'recharts';
import { axis, BRAND, GRID, money, MUTED, shortMoney, tooltip } from '../features/chart-theme';
import { ChartPanel } from './chart-panel';

interface RevenueComparisonProps {
  series: { label: string; current: number; previous: number }[];
  empty: boolean;
}

const RevenueComparison = ({ series, empty }: RevenueComparisonProps) => (
  <ChartPanel title="Faturamento por dia" height={280} empty={empty}>
    <ComposedChart data={series}>
      <CartesianGrid stroke={GRID} vertical={false} />
      <XAxis dataKey="label" {...axis} minTickGap={24} />
      <YAxis {...axis} width={64} tickFormatter={shortMoney} />
      <Tooltip {...tooltip} formatter={money} />
      <Legend />
      <Area dataKey="current" name="Este período" type="monotone" stroke={BRAND} strokeWidth={2} fill={BRAND} fillOpacity={0.18} />
      <Line dataKey="previous" name="Período anterior" type="monotone" stroke={MUTED} strokeDasharray="4 4" dot={false} />
    </ComposedChart>
  </ChartPanel>
);

export default RevenueComparison;
