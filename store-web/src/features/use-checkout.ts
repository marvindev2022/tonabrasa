import { enablePush } from './push';
import { useEffect, useRef, useState } from 'react';
import { openAccount, useAccountSection } from './account-modal';
import { Address, fetchAddresses, fetchProfile, Profile } from './account-api';
import { DeliveryZone, fetchDeliveryZones, fetchLoyalty, Fulfillment, placeOrder } from './orders-api';
import { saveLines } from './cart-lines';
import { useAction } from './use-action';
import { useCoupon } from './use-coupon';
import { useDeliveryQuote } from './use-delivery-quote';

const messages: [RegExp, string][] = [
  [/Store closed/, 'A loja está fechada no momento.'],
  [/unavailable/i, 'Um item esgotou. Revise o carrinho.'],
  [/Invalid sides/, 'Um acompanhamento acabou. Revise o carrinho.'],
  [/Price changed/, 'Os preços mudaram. Confira o total e tente de novo.'],
  [/Coupon/, 'Esse cupom não vale mais. Remova ou troque o cupom.'],
  [/Too many pending/, 'Você já tem 3 pedidos aguardando pagamento. Cancele um para continuar.'],
  [/customerName/, 'No nome, use só letras, números, espaço, hífen e apóstrofo.'],
  [/customerPhone/, 'Cadastre o seu celular em Minha conta para fazer o pedido.'],
  [/Too many units/, 'Pedido grande demais para o site. Diminua a quantidade ou fale com a loja.'],
  [/Too many recent/, 'Muitos pedidos em pouco tempo. Aguarde um pouco ou fale com a loja.'],
  [/neighborhood/, 'Ainda não entregamos nesse bairro. Escolha retirada.'],
];

export const useCheckout = (itemsTotalCents: number, onlineEnabled: boolean, syncCart: () => Promise<unknown>) => {
  const [observation, setObservation] = useState('');
  const [fulfillment, setFulfillment] = useState<Fulfillment>('pickup');
  const [prefersReceipt, setPrefersReceipt] = useState(false);
  const payOnReceipt = prefersReceipt || !onlineEnabled;
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [data, setData] = useState<{ profile: Profile; addresses: Address[]; zones: DeliveryZone[]; rewardCents: number } | null>(null);
  const idempotencyKey = useRef(crypto.randomUUID());
  const action = useAction();
  const coupon = useCoupon();

  const accountOpen = useAccountSection() !== null;

  useEffect(() => {
    if (accountOpen) return;
    Promise.all([fetchProfile(), fetchAddresses(), fetchDeliveryZones(), fetchLoyalty()]).then(
      ([profile, addresses, zones, { rewardCents }]) => setData({ profile, addresses, zones, rewardCents }),
      () => undefined,
    );
  }, [accountOpen]);

  const address = data?.addresses.find(({ id }) => id === chosenId) ?? data?.addresses[0] ?? null;
  const quote = useDeliveryQuote(fulfillment === 'delivery' ? address : null);
  const feeCents = fulfillment === 'delivery' ? (quote?.feeCents ?? null) : 0;
  const loyaltyCents = Math.min(data?.rewardCents ?? 0, itemsTotalCents);
  const couponCents = Math.round((itemsTotalCents * (coupon.coupon?.percent ?? 0)) / 100);
  const couponWins = couponCents > loyaltyCents;
  const discountCents = couponWins ? couponCents : loyaltyCents;
  const totalCents = itemsTotalCents + (feeCents ?? 0) - discountCents;
  const ready = Boolean(data) && (fulfillment === 'pickup' || (Boolean(address) && feeCents !== null));

  const submit = () => {
    void enablePush().catch(() => null);
    return action.run(async () => {
      try {
        await syncCart();
        await placeOrder({
          observation,
          couponCode: coupon.coupon?.code ?? null,
          idempotencyKey: idempotencyKey.current,
          fulfillment,
          payOnReceipt,
          addressId: fulfillment === 'delivery' ? (address?.id ?? null) : null,
          customerName: data!.profile.name,
          customerPhone: data!.profile.phone ?? '',
          expectedTotalCents: totalCents,
        });
      } catch (error) {
        const { message } = error as Error;
        throw new Error(
          messages.find(([pattern]) => pattern.test(message))?.[1] ?? 'Não foi possível fazer o pedido.',
          { cause: error },
        );
      }
      if (couponWins) coupon.clear();
      else setData((current) => current && { ...current, rewardCents: 0 });
      saveLines([]);
      openAccount('pedidos');
      setObservation('');
      idempotencyKey.current = crypto.randomUUID();
    });
  };

  return {
    ...action,
    fulfillment,
    setFulfillment,
    addresses: data?.addresses ?? null,
    address,
    setChosenId,
    payOnReceipt,
    setPrefersReceipt,
    feeCents,
    distanceMeters: quote?.distanceMeters ?? null,
    quoting: fulfillment === 'delivery' && Boolean(address) && !quote,
    servedNeighborhoods: data?.zones.map(({ neighborhood }) => neighborhood) ?? [],
    discountCents,
    discountLabel: couponWins ? `Cupom ${coupon.coupon?.code}` : 'Desconto fidelidade',
    couponKept: Boolean(coupon.coupon) && !couponWins,
    coupon,
    totalCents,
    ready,
    submit,
    observation,
    setObservation,
  };
};
