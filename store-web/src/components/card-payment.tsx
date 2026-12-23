import { useAction } from '../features/use-action';
import { payWithCard } from '../features/orders-api';

export const CardPayment = ({ orderId }: { orderId: string }) => {
  const { pending, run } = useAction();

  return (
    <button type="button" className="button" disabled={pending} onClick={() => run(async () => window.location.assign(await payWithCard(orderId)))}>
      Pagar com cartão
    </button>
  );
};
