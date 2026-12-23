const periods = [
  { days: 1, label: 'Hoje' },
  { days: 7, label: '7 dias' },
  { days: 30, label: '30 dias' },
  { days: 90, label: '90 dias' },
];

export const PeriodPicker = ({ days, onChange }: { days: number; onChange: (days: number) => void }) => (
  <div className="chips" role="group" aria-label="Período">
    {periods.map((period) => (
      <button key={period.days} type="button" aria-pressed={period.days === days} onClick={() => onChange(period.days)}>
        {period.label}
      </button>
    ))}
  </div>
);
