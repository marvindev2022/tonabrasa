import { useEffect, useRef, useState } from 'react';
import { Loyalty } from '../../../store-web/src/features/orders-api';
import { useAction } from '../../../store-web/src/features/use-action';
import { Product } from './catalog-api';
import { fetchCounterLoyalty, PaymentMethod, sell } from './orders-api';

export const priceOf = (product: Product): number => product.promoPriceCents ?? product.priceCents;

export const useCounterCart = (products: Product[], phone: string) => {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const idempotencyKey = useRef(crypto.randomUUID());
  const action = useAction();
  const [found, setFound] = useState<{ phone: string; loyalty: Loyalty } | null>(null);
  const digits = phone.replace(/\D/g, '');
  const known = digits.length >= 10;
  const loyalty = known && found?.phone === digits ? found.loyalty : null;

  useEffect(() => {
    if (!known) return;
    fetchCounterLoyalty(digits).then(
      (next) => setFound({ phone: digits, loyalty: next }),
      () => undefined,
    );
  }, [digits, known]);

  const lines = products
    .filter((product) => quantities[product.id])
    .map((product) => ({ product, quantity: quantities[product.id] }));
  const subtotalCents = lines.reduce((sum, line) => sum + priceOf(line.product) * line.quantity, 0);
  const discountCents = Math.min(loyalty?.rewardCents ?? 0, subtotalCents);
  const totalCents = subtotalCents - discountCents;

  const add = (productId: string, delta: number) =>
    setQuantities((current) => ({
      ...current,
      [productId]: Math.min(999, Math.max(0, (current[productId] ?? 0) + delta)),
    }));

  const finish = (paymentMethod: PaymentMethod, customerName: string) =>
    action.run(async () => {
      try {
        await sell({
          idempotencyKey: idempotencyKey.current,
          paymentMethod,
          customerName,
          customerPhone: known ? digits : null,
          expectedTotalCents: totalCents,
          items: lines.map(({ product, quantity }) => ({ productId: product.id, quantity })),
        });
      } catch (error) {
        const unavailable = /Unavailable: (.*)/.exec((error as Error).message);
        const { message } = error as Error;
        const reason = message.includes('Cash is closed')
          ? 'O caixa está fechado. Abra o caixa para vender.'
          : message.includes('customerName')
            ? 'No nome, use só letras, números, espaço, hífen e apóstrofo.'
            : 'Não foi possível registrar a venda.';
        throw new Error(unavailable ? `Sem estoque: ${unavailable[1]}.` : reason, { cause: error });
      }
      idempotencyKey.current = crypto.randomUUID();
      setQuantities({});
      setFound(null);
    }, 'Venda registrada.');

  return { ...action, lines, loyalty, discountCents, totalCents, quantities, add, finish };
};
