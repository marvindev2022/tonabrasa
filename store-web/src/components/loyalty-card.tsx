import { formatMoney } from '../features/money';
import { Loyalty } from '../features/orders-api';

export const LoyaltyCard = ({ loyalty: { progress, goal, rewardCents } }: { loyalty: Loyalty }) => (
  <div className="address">
    <h3>Fidelidade</h3>
    {rewardCents > 0 ? (
      <p className="success">Você ganhou {formatMoney(rewardCents)} de desconto no próximo pedido.</p>
    ) : (
      <>
        <p className="muted">
          {progress} de {goal} compras. Na {goal}ª você ganha desconto de 50% da sua média.
        </p>
        <progress value={progress} max={goal} aria-label="Compras para o desconto" />
      </>
    )}
  </div>
);
