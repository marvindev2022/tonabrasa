import { formatMoney } from '../../../store-web/src/features/money';
import { useStored } from '../features/use-stored';

interface StatusCardProps {
  online: boolean;
  onToggle: () => void;
  earnedCents: number;
  deliveries: number;
}

export const StatusCard = ({ online, onToggle, earnedCents, deliveries }: StatusCardProps) => {
  const [goal, setGoal] = useStored('courier-goal', 100);
  const percent = goal ? Math.min(100, Math.round(earnedCents / goal)) : 0;

  return (
    <section className="panel" aria-label="Seu turno">
      <div className="line-row">
        <strong className={online ? 'status online' : 'status'}>{online ? 'Online' : 'Pausado'}</strong>
        <button type="button" className="button secondary" onClick={onToggle}>
          {online ? 'Pausar' : 'Ficar online'}
        </button>
      </div>
      <strong className="amount">{formatMoney(earnedCents)}</strong>
      <span className="muted">{deliveries} entregas nas últimas 24 h</span>
      <label className="line-row">
        <span>Meta do dia (R$)</span>
        <input className="goal" type="number" min={0} step={10} value={goal} onChange={(event) => setGoal(Number(event.target.value))} />
      </label>
      <progress max={100} value={percent} aria-label="Progresso da meta" />
      <span className="muted">{percent}% da meta</span>
    </section>
  );
};
