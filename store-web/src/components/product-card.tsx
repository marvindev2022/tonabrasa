import { MenuProduct } from '../features/api';
import { formatPrice } from '../features/money';
import { AddControl } from './add-control';

interface ProductCardProps {
  product: MenuProduct;
  quantity: number;
  onChange: (delta: number) => void;
}

const noteOf = ({ soldOut, lowStock, highlight }: MenuProduct): string => {
  if (soldOut || !lowStock) return highlight;
  return lowStock === 1 ? 'Última unidade' : `Últimas ${lowStock} unidades`;
};

export const ProductCard = ({ product, quantity, onChange }: ProductCardProps) => (
  <article className={product.soldOut ? 'product unavailable' : 'product'}>
    {product.photoUrl && (
      <figure>
        <img src={product.photoUrl} alt="" loading="lazy" />
      </figure>
    )}
    <h3>{product.name}</h3>
    <p className="product-description">{product.description}</p>
    {product.contents && <p className="product-description">{product.contents}</p>}
    <p className="product-note">{noteOf(product)}</p>
    <div className="product-buy">
      <p className="product-price">
        {product.originalPriceCents !== null && <s>{formatPrice(product.originalPriceCents)}</s>}
        <strong>{formatPrice(product.priceCents)}</strong>
      </p>
      <AddControl
        label={product.name}
        quantity={quantity}
        max={product.lowStock ?? undefined}
        soldOut={product.soldOut}
        onChange={onChange}
      />
    </div>
  </article>
);
