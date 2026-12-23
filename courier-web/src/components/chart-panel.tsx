import { ReactElement } from 'react';
import { ResponsiveContainer } from 'recharts';

export const ChartPanel = ({ title, empty, children }: { title: string; empty: boolean; children: ReactElement }) => (
  <section className="panel" aria-label={title}>
    <h2>{title}</h2>
    {empty ? (
      <p className="muted">Sem rotas no período.</p>
    ) : (
      <ResponsiveContainer width="100%" height={240}>
        {children}
      </ResponsiveContainer>
    )}
  </section>
);
