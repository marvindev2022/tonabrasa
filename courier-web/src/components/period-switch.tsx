const PERIODS = [
  { days: 1, label: '24 h' },
  { days: 7, label: '7 dias' },
  { days: 30, label: '30 dias' },
];

export const PeriodSwitch = ({ days, onChange }: { days: number; onChange: (days: number) => void }) => (
  <div className="switch">
    {PERIODS.map((period) => (
      <button type="button" key={period.days} aria-pressed={days === period.days} onClick={() => onChange(period.days)}>
        {period.label}
      </button>
    ))}
  </div>
);
