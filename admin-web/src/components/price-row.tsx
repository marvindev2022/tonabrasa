import { useState } from 'react';
import { formatMoney } from '../../../store-web/src/features/money';
import { Product, Purchase } from '../features/catalog-api';
import { fromCents, toCents } from '../features/price';
import { healthLabels, healthOf, metricsOf, portionCost, purchaseOf, suggestedPrice, yieldOf } from '../features/pricing';

const units = {
  un: { label: 'un', portion: 'un', size: 1 },
  kg: { label: 'kg', portion: 'g', size: 400 },
  l: { label: 'litro', portion: 'ml', size: 300 },
  pct: { label: 'pacote', portion: 'un', size: 1 },
};

interface PriceRowProps {
  product: Product;
  costCents: number | null;
  targetCmv: number;
  pending: boolean;
  onSave: (changes: Purchase & { priceCents: number; costCents: number | null }) => void;
}

export const PriceRow = ({ product, costCents, targetCmv, pending, onSave }: PriceRowProps) => {
  const saved = purchaseOf(product, costCents);
  const [unit, setUnit] = useState(saved.purchaseUnit);
  const [paid, setPaid] = useState(fromCents(saved.purchaseCents));
  const [portion, setPortion] = useState(saved.portionSize);
  const [pack, setPack] = useState(saved.packSize);
  const [price, setPrice] = useState(fromCents(product.priceCents));
  const purchase = { purchaseUnit: unit, purchaseCents: paid ? toCents(paid) : null, portionSize: unit === 'un' ? 1 : portion, packSize: unit === 'pct' ? pack : 1 };
  const typedCost = portionCost(purchase);
  const typedPrice = toCents(price);
  const metrics = typedCost !== null && typedPrice > 0 ? metricsOf(typedPrice, typedCost) : null;
  const suggestion = typedCost ? suggestedPrice(typedCost, targetCmv) : null;
  const health = healthOf(metrics?.cmv ?? null, targetCmv);
  const changed =
    typedPrice !== product.priceCents ||
    purchase.purchaseUnit !== saved.purchaseUnit ||
    purchase.purchaseCents !== saved.purchaseCents ||
    purchase.portionSize !== saved.portionSize ||
    purchase.packSize !== saved.packSize;

  const changeUnit = (next: Purchase['purchaseUnit']) => {
    setUnit(next);
    setPortion(units[next].size);
  };

  return (
    <tr className={`health-${health}`}>
      <th scope="row">{product.name}</th>
      <td>
        <input inputMode="decimal" aria-label={`Valor de compra de ${product.name}`} value={paid} onChange={(event) => setPaid(event.target.value)} />{' '}
        <select aria-label={`Unidade de compra de ${product.name}`} value={unit} onChange={(event) => changeUnit(event.target.value as Purchase['purchaseUnit'])}>
          {Object.entries(units).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        {unit === 'pct' && (
          <>
            {' com '}
            <input type="number" min={1} aria-label={`Unidades no pacote de ${product.name}`} value={pack || ''} onChange={(event) => setPack(Number(event.target.value))} />
          </>
        )}
      </td>
      <td>
        {unit === 'un' ? (
          '1 un'
        ) : (
          <>
            <input type="number" min={1} aria-label={`Porção de ${product.name}`} value={portion || ''} onChange={(event) => setPortion(Number(event.target.value))} />{' '}
            {units[unit].portion}
          </>
        )}
      </td>
      <td>{purchase.purchaseUnit !== 'un' && purchase.portionSize > 0 ? `${yieldOf(purchase).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}×` : '–'}</td>
      <td>{typedCost === null ? '–' : formatMoney(typedCost)}</td>
      <td>
        <input inputMode="decimal" aria-label={`Preço de ${product.name}`} value={price} onChange={(event) => setPrice(event.target.value)} />
      </td>
      <td>
        <span className="health-badge">
          {metrics ? `${metrics.cmv}% · ` : ''}
          {healthLabels[health]}
        </span>
      </td>
      <td>{metrics ? `${metrics.margin}% · ${formatMoney(metrics.profitCents)}` : '–'}</td>
      <td>{metrics?.markup ? `${metrics.markup.toFixed(1).replace('.', ',')}×` : '–'}</td>
      <td>
        {suggestion ? (
          <button type="button" className="link" onClick={() => setPrice(fromCents(suggestion))}>
            {formatMoney(suggestion)}
          </button>
        ) : (
          '–'
        )}
      </td>
      <td>
        <button
          type="button"
          className="link"
          disabled={pending || !changed || !(typedPrice > 0) || !(purchase.portionSize > 0) || !(purchase.packSize > 0)}
          onClick={() => onSave({ ...purchase, priceCents: typedPrice, costCents: typedCost })}
        >
          Salvar
        </button>
      </td>
    </tr>
  );
};
