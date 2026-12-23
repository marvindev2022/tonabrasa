import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import { axis, BRAND, GRID, MUTED, tooltip } from '../../../admin-web/src/features/chart-theme';
import { ChartPanel } from '../components/chart-panel';
import { Metric } from '../components/metric';
import { PeriodSwitch } from '../components/period-switch';
import { fetchRates } from '../features/delivery-api';
import { performanceOf, timeByDay } from '../features/performance';
import { useRuns } from '../features/use-runs';

export const PerformancePage = () => {
  const { days, setDays, runs } = useRuns();
  const [promised, setPromised] = useState<number | null>(null);
  const list = runs ?? [];

  useEffect(() => {
    fetchRates().then(({ deliveryMinutes }) => setPromised(deliveryMinutes), () => undefined);
  }, []);

  if (promised === null) return <p className="muted">Carregando…</p>;
  const result = performanceOf(list, promised);
  const rated = Math.max(1, ...result.stars.map(({ count }) => count));

  return (
    <>
      <PeriodSwitch days={days} onChange={setDays} />
      <div className="metrics">
        <Metric label="Sua nota" value={result.rating === null ? '—' : `★ ${result.rating.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}`} />
        <Metric label="No horário" value={result.onTimePercent === null ? '—' : `${result.onTimePercent}%`} />
        <Metric label="Atrasadas" value={result.late} />
        <Metric label="Atraso médio" value={`${result.delayMinutes} min`} />
        <Metric label="Pedido até a porta" value={`${result.deliveryMinutes} min`} />
        <Metric label="Prazo prometido" value={`${promised} min`} />
        <Metric label="Avaliações" value={result.ratings} />
      </div>
      <ChartPanel title="Tempo de rota: estimado x real (min)" empty={list.length === 0}>
        <BarChart data={timeByDay(list)}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="day" {...axis} />
          <YAxis width={32} {...axis} />
          <Tooltip {...tooltip} />
          <Legend />
          <Bar dataKey="estimated" name="Estimado" fill={MUTED} radius={[4, 4, 0, 0]} />
          <Bar dataKey="real" name="Real" fill={BRAND} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartPanel>
      <section className="panel" aria-label="Notas recebidas">
        <h2>Notas recebidas</h2>
        {result.ratings === 0 && <p className="muted">Nenhuma avaliação no período.</p>}
        {result.ratings > 0 &&
          result.stars.map(({ star, count }) => (
            <div className="rank" key={star}>
              <p className="line-row">
                <span>{'★'.repeat(star)}</span>
                <b>{count}</b>
              </p>
              <span className="rank-bar" style={{ width: `${(count / rated) * 100}%` }} />
            </div>
          ))}
      </section>
    </>
  );
};
