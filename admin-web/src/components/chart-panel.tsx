import { ReactElement } from 'react';
import { ResponsiveContainer } from 'recharts';

interface ChartPanelProps {
  title: string;
  height?: number;
  empty: boolean;
  children: ReactElement;
}

export const ChartPanel = ({ title, height = 240, empty, children }: ChartPanelProps) => (
  <section className="panel" aria-label={title}>
    <h2>{title}</h2>
    {empty ? (
      <p className="muted">Sem vendas no período.</p>
    ) : (
      <ResponsiveContainer width="100%" height={height}>
        {children}
      </ResponsiveContainer>
    )}
  </section>
);
