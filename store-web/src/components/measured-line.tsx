import { CartItem } from '../features/api';
import { formatPrice } from '../features/money';

interface MeasuredLineProps {
  items: CartItem[];
  cutIds: Set<string>;
  onRemove: () => void;
  onAdjust: () => void;
  onObserve: (productId: string, observation: string) => void;
}

const GRAMS = 100;

export const MeasuredLine = ({ items, cutIds, onRemove, onAdjust, onObserve }: MeasuredLineProps) => {
  const cuts = items.filter((item) => cutIds.has(item.productId));
  const grams = cuts.reduce((sum, item) => sum + item.quantity * GRAMS, 0);
  const total = items.reduce((sum, item) => sum + (item.available ? item.totalCents : 0), 0);
  const [first] = cuts;

  return (
    <article className="line measured">
      <div>
        <div className="line-row">
          <h3>Na medida certa · {grams} g</h3>
          <strong>{formatPrice(total)}</strong>
        </div>
        {items.some((item) => !item.available) && <p className="error">Há item indisponível, ajuste o combo.</p>}
        <details>
          <summary>Ver itens</summary>
          <ul>
            {items.map((item) => (
              <li key={item.productId} className={item.available ? 'muted' : 'error'}>
                {cutIds.has(item.productId)
                  ? `${item.quantity * GRAMS} g · ${item.name.replace(` · ${GRAMS} g`, '')}`
                  : `${item.quantity}× ${item.name}`}
              </li>
            ))}
          </ul>
        </details>
        <input
          className="observation-input"
          aria-label="Observação para o combo na medida certa"
          placeholder="Observação: sem cebola, bem passado..."
          maxLength={140}
          defaultValue={first.observation ?? ''}
          onBlur={(event) => {
            const value = event.target.value.trim();
            if (value !== (first.observation ?? '')) onObserve(first.productId, value);
          }}
        />
        <div className="line-row">
          <button type="button" className="link" onClick={onRemove}>
            Remover
          </button>
          <button type="button" className="link" onClick={onAdjust}>
            Ajustar
          </button>
        </div>
      </div>
    </article>
  );
};
