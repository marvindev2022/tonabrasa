import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import { CustomerProfile } from '../features/customer-api';
import { byFrequency, byRecency, fansByProduct, revenueByNeighborhood } from '../features/customer-series';
import { axis, BRAND, GRID, money, shortMoney, tooltip } from '../features/chart-theme';
import { ChartPanel } from './chart-panel';

const countChart = (data: { label: string; customers: number }[]) => (
  <BarChart data={data}>
    <CartesianGrid stroke={GRID} vertical={false} />
    <XAxis dataKey="label" {...axis} />
    <YAxis {...axis} width={32} allowDecimals={false} />
    <Tooltip {...tooltip} />
    <Bar dataKey="customers" name="Clientes" fill={BRAND} radius={[4, 4, 0, 0]} maxBarSize={32} />
  </BarChart>
);

const rankingChart = (data: { label: string; value: number }[], name: string, isMoney = false) => (
  <BarChart data={data} layout="vertical">
    <CartesianGrid stroke={GRID} horizontal={false} />
    <XAxis type="number" {...axis} allowDecimals={false} tickFormatter={isMoney ? shortMoney : undefined} />
    <YAxis type="category" dataKey="label" {...axis} width={140} />
    <Tooltip {...tooltip} formatter={isMoney ? money : undefined} />
    <Bar dataKey="value" name={name} fill={BRAND} radius={[0, 4, 4, 0]} maxBarSize={22} />
  </BarChart>
);

const CustomerCharts = ({ customers }: { customers: CustomerProfile[] }) => (
  <>
    <div className="columns">
      <ChartPanel title="Quantas vezes compraram" empty={false}>
        {countChart(byFrequency(customers))}
      </ChartPanel>
      <ChartPanel title="Última compra há" empty={false}>
        {countChart(byRecency(customers))}
      </ChartPanel>
    </div>
    <div className="columns">
      <ChartPanel title="Faturamento por bairro do cliente" height={300} empty={false}>
        {rankingChart(revenueByNeighborhood(customers), 'Faturamento', true)}
      </ChartPanel>
      <ChartPanel title="Item favorito dos clientes" height={300} empty={false}>
        {rankingChart(fansByProduct(customers), 'Clientes')}
      </ChartPanel>
    </div>
  </>
);

export default CustomerCharts;
