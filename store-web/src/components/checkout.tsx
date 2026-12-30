import { accountLink } from '../features/account-modal';
import { formatMoney } from '../features/money';
import { useStoreInfo } from '../features/store-info';
import { useCheckout } from '../features/use-checkout';
import { ClosedNotice } from './closed-notice';
import { CouponField } from './coupon-field';

interface CheckoutProps {
  itemsTotalCents: number;
  blocked: boolean;
  syncCart: () => Promise<unknown>;
}

export const Checkout = ({ itemsTotalCents, blocked, syncCart }: CheckoutProps) => {
  const info = useStoreInfo();
  const onlineMethods = [info?.cardEnabled && 'cartão', info?.pixEnabled && 'Pix'].filter(Boolean).join(' ou ');
  const checkout = useCheckout(itemsTotalCents, Boolean(onlineMethods), syncCart);
  const delivery = checkout.fulfillment === 'delivery';

  return (
    <aside className="summary">
      <fieldset className="choices">
        <legend>Como quer receber?</legend>
        {(['pickup', 'delivery'] as const).map((option) => (
          <label className="check" key={option}>
            <input
              type="radio"
              name="fulfillment"
              checked={checkout.fulfillment === option}
              onChange={() => checkout.setFulfillment(option)}
            />
            {option === 'pickup' ? 'Retirar na loja' : 'Entrega'}
          </label>
        ))}
      </fieldset>
      <fieldset className="choices">
        <legend>Como quer pagar?</legend>
        {onlineMethods && (
          <label className="check">
            <input type="radio" name="payment" checked={!checkout.payOnReceipt} onChange={() => checkout.setPrefersReceipt(false)} />
            Agora, com {onlineMethods}
          </label>
        )}
        <label className="check">
          <input type="radio" name="payment" checked={checkout.payOnReceipt} onChange={() => checkout.setPrefersReceipt(true)} />
          {delivery ? 'Na entrega' : 'Na retirada'}
        </label>
      </fieldset>
      {delivery && checkout.addresses && (
        <>
          {checkout.address ? (
            <label className="field">
              Endereço
              <select value={checkout.address.id} onChange={(event) => checkout.setChosenId(event.target.value)}>
                {checkout.addresses.map(({ id, label, district }) => (
                  <option key={id} value={id}>
                    {label} · {district}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="muted">Nenhum endereço cadastrado.</p>
          )}
          <a className="link" href={accountLink('enderecos')}>
            Gerenciar endereços
          </a>
          {checkout.address && !checkout.quoting && checkout.feeCents === null && (
            <p className="error">
              Ainda não entregamos nesse bairro. Atendemos: {checkout.servedNeighborhoods.join(', ')}.
            </p>
          )}
        </>
      )}
      {delivery && checkout.feeCents !== null && checkout.address && (
        <p className="line-row muted">
          <span>
            Taxa de entrega
            {checkout.distanceMeters !== null && ` (${(checkout.distanceMeters / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km)`}
          </span>
          <span>{formatMoney(checkout.feeCents)}</span>
        </p>
      )}
      {checkout.discountCents > 0 && (
        <p className="line-row success">
          <span>{checkout.discountLabel}</span>
          <span>- {formatMoney(checkout.discountCents)}</span>
        </p>
      )}
      <CouponField {...checkout.coupon} />
      {checkout.couponKept && <p className="muted">Seu desconto fidelidade é maior. O cupom fica para a próxima.</p>}
      <label className="field">
        Observação do pedido
        <textarea
          rows={2}
          maxLength={200}
          placeholder="Ex.: sem talheres, tocar o interfone"
          value={checkout.observation}
          onChange={(event) => checkout.setObservation(event.target.value)}
        />
      </label>
      <p className="total">
        <span>Total</span>
        <strong>{formatMoney(checkout.totalCents)}</strong>
      </p>
      <ClosedNotice info={info} />
      {blocked && <p className="error">Remova os itens indisponíveis para continuar.</p>}
      <button
        type="button"
        className="button"
        disabled={blocked || checkout.pending || !checkout.ready || info?.open === false}
        onClick={checkout.submit}
      >
        Fazer pedido
      </button>
    </aside>
  );
};
