interface MetricProps {
  label: string;
  value: string | number;
  delta?: number | null;
}

export const Metric = ({ label, value, delta }: MetricProps) => (
  <div className="metric">
    <p>{label}</p>
    <strong>{value}</strong>
    {delta !== undefined && (
      <small className="muted">
        {delta === null ? 'Sem período anterior' : `${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)}% vs. anterior`}
      </small>
    )}
  </div>
);
