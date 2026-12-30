import { closeModal } from '../features/account-modal';
import { Modal } from './modal';
import { Checkout } from './checkout';
import { MeasuredLine } from './measured-line';
import { SidePicker } from './side-picker';
import { Stepper } from './stepper';
import { formatMoney, formatPrice } from '../features/money';
import { isSignedIn, signIn } from '../features/session';
import { Store } from '../features/use-store';

const Thumbnail = ({ url, name }: { url?: string | null; name: string }) =>
  url ? <img src={url} alt={name} /> : null;

export const CartModal = ({ menu, cart, changeQuantity, chooseSides, observe, syncCart }: Store) => {
  const products = menu?.flatMap((category) => category.products) ?? [];
  const items = cart?.items ?? [];
  const sideOptions = (menu ?? [])
    .filter((category) => category.isSides)
    .flatMap((category) => category.products)
    .filter((product) => !product.soldOut)
    .map((product) => product.name);
  const measured = menu?.find((category) => category.isByWeight);
  const cutIds = new Set(measured?.products.map((product) => product.id));
  const sideIds = new Set(menu?.filter((category) => category.isSides).flatMap((category) => category.products.map(({ id }) => id)));
  const hasCut = items.some((item) => cutIds.has(item.productId));
  const grouped = hasCut ? items.filter((item) => cutIds.has(item.productId) || sideIds.has(item.productId)) : [];
  const sidesOf = (productId: string) => products.find(({ id }) => id === productId)?.sidesIncluded ?? 0;

  return (
    <Modal title="Seu carrinho" onClose={closeModal}>
        <section>
          <h2>Itens</h2>
          {items.length === 0 && <p className="muted">Seu carrinho está vazio.</p>}
          {hasCut && (
            <MeasuredLine
              items={grouped}
              cutIds={cutIds}
              onRemove={() => grouped.forEach((item) => changeQuantity(item.productId, -item.quantity))}
              onAdjust={() => {
                closeModal();
                requestAnimationFrame(() => document.getElementById(measured!.id)?.scrollIntoView());
              }}
              onObserve={observe}
            />
          )}
          {items.filter((item) => !grouped.includes(item)).map((item) => (
            <article className="line" key={item.productId}>
              <Thumbnail url={products.find(({ id }) => id === item.productId)?.photoUrl} name={item.name} />
              <div>
                <div className="line-row">
                  <h3>{item.name}</h3>
                  <strong>{formatPrice(item.totalCents)}</strong>
                </div>
                <p className={item.available ? 'muted' : 'error'}>
                  {item.available ? `${formatPrice(item.unitPriceCents)} cada` : 'Esgotado. Remova para finalizar o pedido.'}
                </p>
                {sidesOf(item.productId) > 0 && sideOptions.length > 0 && (
                  <SidePicker
                    options={sideOptions}
                    chosen={item.sides}
                    limit={sidesOf(item.productId)}
                    onChange={(sides) => chooseSides(item.productId, sides)}
                  />
                )}
                <input
                  className="observation-input"
                  aria-label={`Observação para ${item.name}`}
                  placeholder="Observação: sem cebola, bem passado..."
                  maxLength={140}
                  defaultValue={item.observation ?? ''}
                  onBlur={(event) => {
                    const value = event.target.value.trim();
                    if (value !== (item.observation ?? '')) observe(item.productId, value);
                  }}
                />
                <div className="line-row">
                  <button type="button" className="link" onClick={() => changeQuantity(item.productId, -item.quantity)}>
                    Remover
                  </button>
                  <Stepper
                    label={item.name}
                    quantity={item.quantity}
                    disabled={!item.available}
                    onChange={(delta) => changeQuantity(item.productId, delta)}
                  />
                </div>
              </div>
            </article>
          ))}
        </section>
        {items.length > 0 &&
          (isSignedIn() ? (
            <Checkout
              itemsTotalCents={cart?.totalCents ?? 0}
              blocked={items.some((item) => !item.available)}
              syncCart={syncCart}
            />
          ) : (
            <aside className="summary">
              <p className="total">
                <span>Total</span>
                <strong>{formatMoney(cart?.totalCents ?? 0)}</strong>
              </p>
              <button type="button" className="button" onClick={signIn}>
                Entrar para finalizar
              </button>
            </aside>
          ))}
    </Modal>
  );
};
