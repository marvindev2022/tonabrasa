import { formatMoney } from '../../../store-web/src/features/money';
import { Product } from '../features/catalog-api';

interface ProductRowProps {
  product: Product;
  onFeature: () => void;
  onPause: () => void;
  onEdit: () => void;
  onRemove: () => void;
}

const stockOf = ({ dailyLimit, stockQty }: Product): string => {
  if (dailyLimit !== null) return `Hoje: restam ${stockQty} de ${dailyLimit}`;
  return stockQty === null ? 'Sem limite por dia' : `Estoque: ${stockQty}`;
};

export const ProductRow = ({ product, onFeature, onPause, onEdit, onRemove }: ProductRowProps) => (
  <article className="row">
    {product.photoUrl ? (
      <img src={product.photoUrl} alt="" />
    ) : (
      <div className="card-placeholder" aria-hidden="true">
        {product.name.charAt(0)}
      </div>
    )}
    <div className="row-info">
      <h3>
        {product.name}
        {product.comboItems.length > 0 && <span className="badge">Combo</span>}
        {product.paused && <span className="badge">Pausado</span>}
      </h3>
      <p className="row-price">
        {product.promoPriceCents === null ? (
          formatMoney(product.priceCents)
        ) : (
          <>
            <s>{formatMoney(product.priceCents)}</s> {formatMoney(product.promoPriceCents)}
          </>
        )}
      </p>
      <p className="muted">{stockOf(product)}</p>
    </div>
    <div className="row-actions">
      <button
        type="button"
        className="star"
        aria-label={`Destacar ${product.name}`}
        aria-pressed={product.featured}
        onClick={onFeature}
      >
        {product.featured ? '★' : '☆'}
      </button>
      <button type="button" className="link" onClick={onPause}>
        {product.paused ? 'Retomar' : 'Pausar'}
      </button>
      <button type="button" className="link" onClick={onEdit}>
        Editar
      </button>
      <button type="button" className="link" onClick={onRemove}>
        Remover
      </button>
    </div>
  </article>
);
