import { Cart, MenuProduct } from '../features/api';
import { formatMoney } from '../features/money';
import { Stepper } from './stepper';

interface WeightBuilderProps {
  cuts: MenuProduct[];
  sides: MenuProduct[];
  cart: Cart | null;
  changeQuantity: (productId: string, delta: number) => void;
}

const GRAMS = 100;

export const WeightBuilder = ({ cuts, sides, cart, changeQuantity }: WeightBuilderProps) => {
  const choose = (products: MenuProduct[]) =>
    products.map((product) => ({
      product,
      quantity: cart?.items.find((item) => item.productId === product.id)?.quantity ?? 0,
    }));
  const chosenCuts = choose(cuts);
  const chosenSides = choose(sides);
  const all = [...chosenCuts, ...chosenSides];
  const grams = chosenCuts.reduce((sum, { quantity }) => sum + quantity * GRAMS, 0);
  const extras = chosenSides.reduce((sum, { quantity }) => sum + quantity, 0);
  const total = all.reduce((sum, { product, quantity }) => sum + quantity * product.priceCents, 0);
  const summary = [grams && `${grams} g de carne`, extras && `${extras} ${extras === 1 ? 'acompanhamento' : 'acompanhamentos'}`]
    .filter(Boolean)
    .join(' + ');

  const rows = (chosen: typeof all, weighed: boolean) => (
    <ul className="grid">
      {chosen.map(({ product, quantity }) => (
        <li key={product.id}>
          {product.photoUrl && <img src={product.photoUrl} alt="" loading="lazy" />}
          <span>
            <strong>{product.name}</strong>
            <small className="muted">{product.soldOut ? 'Esgotado' : formatMoney(product.priceCents)}</small>
          </span>
          <b>{weighed ? `${quantity * GRAMS} g` : ''}</b>
          <Stepper
            label={product.name}
            quantity={quantity}
            disabled={product.soldOut}
            onChange={(delta) => changeQuantity(product.id, delta)}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="builder">
      <p className="muted">Escolha os cortes de 100 em 100 g e junte os acompanhamentos.</p>
      <h3>Cortes</h3>
      {rows(chosenCuts, true)}
      <h3>Acompanhamentos</h3>
      {rows(chosenSides, false)}
      <p className="builder-total" aria-live="polite">
        <span>{summary ? `Seu combo: ${summary}` : 'Seu combo está vazio'}</span>
        <strong>{formatMoney(total)}</strong>
      </p>
    </div>
  );
};
