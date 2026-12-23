export const Metric = ({ value, label }: { value: string | number; label: string }) => (
  <div className="panel">
    <strong>{value}</strong>
    <span className="muted">{label}</span>
  </div>
);
