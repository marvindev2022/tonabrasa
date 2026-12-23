import { Skeleton } from '../../../store-web/src/components/skeleton';
import { useEffect, useState } from 'react';
import { Field } from '../../../store-web/src/components/field';
import { Stepper } from '../../../store-web/src/components/stepper';
import { formatMoney } from '../../../store-web/src/features/money';
import { fetchCash } from '../features/cash-api';
import { PaymentMethod, paymentLabels } from '../features/orders-api';
import { useCatalog } from '../features/use-catalog';
import { priceOf, useCounterCart } from '../features/use-counter-cart';

const methods: PaymentMethod[] = ['cash', 'pix', 'debit', 'credit'];

export const SellPage = ({ onOpenCash }: { onOpenCash: () => void }) => {
  const [cashClosed, setCashClosed] = useState(false);
  const { catalog } = useCatalog();
  const [search, setSearch] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const cart = useCounterCart(catalog?.products ?? [], phone);
  const found = catalog?.products.filter(
    (product) => !product.paused && product.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  useEffect(() => {
    fetchCash().then(
      (cash) => setCashClosed(!cash.current),
      () => undefined,
    );
  }, []);

  const finish = async () => {
    if (!(await cart.finish(method, customer))) return;
    setCustomer('');
    setPhone('');
  };

  return (
    <div className="pos">
      <section aria-label="Produtos">
        <Field label="Buscar produto" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
        {!found && <Skeleton shape="tiles" />}
        <div className="tiles">
          {found?.map((product) => (
            <button
              key={product.id}
              type="button"
              className="tile"
              disabled={product.stockQty === 0}
              onClick={() => cart.add(product.id, 1)}
            >
              {product.photoUrl ? (
                <img src={product.photoUrl} alt="" loading="lazy" />
              ) : (
                <span className="card-placeholder" aria-hidden="true">
                  {product.name.charAt(0)}
                </span>
              )}
              <span>{product.name}</span>
              <b>{formatMoney(priceOf(product))}</b>
              <small>
                {product.stockQty === null ? '' : `Restam ${product.stockQty}`}
                {cart.quantities[product.id] ? ` · ${cart.quantities[product.id]} na venda` : ''}
              </small>
            </button>
          ))}
        </div>
      </section>
      <aside className="panel" aria-label="Venda atual">
        <h2>Venda atual</h2>
        {cart.lines.length === 0 && <p className="muted">Toque nos produtos para adicionar.</p>}
        {cart.lines.map(({ product, quantity }) => (
          <div className="line-row" key={product.id}>
            <span>{product.name}</span>
            <Stepper label={product.name} quantity={quantity} max={999} onChange={(delta) => cart.add(product.id, delta)} />
          </div>
        ))}
        <div className="chips" role="group" aria-label="Forma de pagamento">
          {methods.map((key) => (
            <button key={key} type="button" aria-pressed={method === key} onClick={() => setMethod(key)}>
              {paymentLabels[key]}
            </button>
          ))}
        </div>
        <Field label="Cliente (opcional)" value={customer} maxLength={80} onChange={(event) => setCustomer(event.target.value)} />
        <Field label="Celular (opcional, conta fidelidade)" type="tel" value={phone} maxLength={15} onChange={(event) => setPhone(event.target.value)} />
        {cart.loyalty && (
          <p className="muted">
            {cart.loyalty.rewardCents > 0
              ? `Ganhou ${formatMoney(cart.loyalty.rewardCents)} de desconto.`
              : `${cart.loyalty.progress} de ${cart.loyalty.goal} compras no balcão.`}
          </p>
        )}
        {cart.discountCents > 0 && (
          <p className="line-row success">
            <span>Desconto fidelidade</span>
            <span>- {formatMoney(cart.discountCents)}</span>
          </p>
        )}
        <p className="total">
          <span>Total</span>
          <strong>{formatMoney(cart.totalCents)}</strong>
        </p>
        {cashClosed && (
          <p className="muted">
            O caixa está fechado.{' '}
            <button type="button" className="link" onClick={onOpenCash}>
              Abrir caixa
            </button>
          </p>
        )}
        <button type="button" className="button" disabled={cashClosed || !cart.lines.length || cart.pending} onClick={finish}>
          Finalizar venda
        </button>
      </aside>
    </div>
  );
};
