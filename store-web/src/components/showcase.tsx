import { useEffect, useState } from 'react';
import { MenuCategory } from '../features/api';
import { chooseCoupon, chosenCoupon } from '../features/chosen-coupon';
import { Coupon, fetchFeaturedCoupons } from '../features/coupons-api';
import { Store } from '../features/use-store';
import { ProductCard } from './product-card';

interface ShowcaseProps {
  sections: MenuCategory[];
  cart: Store['cart'];
  changeQuantity: Store['changeQuantity'];
}

export const Showcase = ({ sections, cart, changeQuantity }: ShowcaseProps) => {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [chosen, setChosen] = useState(chosenCoupon);
  const products = new Map(sections.flatMap((section) => section.products).map((product) => [product.id, product]));
  const spotlight = [...products.values()]
    .filter((product) => product.featured || (product.originalPriceCents !== null && !product.soldOut))
    .sort((a, b) => Number(b.featured) - Number(a.featured) || b.priceCents - a.priceCents);

  useEffect(() => {
    void fetchFeaturedCoupons().then(setCoupons, () => undefined);
  }, []);

  if (!coupons.length && !spotlight.length) return null;

  const use = (code: string) => {
    chooseCoupon(code);
    setChosen(code);
  };

  return (
    <section className="showcase" aria-label="Destaques e promoções">
      <h2>Destaques da brasa</h2>
      {coupons.map((coupon) => (
        <article key={coupon.code} className="coupon-card">
          <strong>{coupon.percent}% OFF</strong>
          <div>
            <h3>{coupon.title}</h3>
            <p className="muted">
              Cupom {coupon.code} · até {new Date(coupon.expiresAt).toLocaleDateString('pt-BR')} · uma vez por cliente
            </p>
          </div>
          <button type="button" className="button" aria-pressed={chosen === coupon.code} onClick={() => use(coupon.code)}>
            {chosen === coupon.code ? 'Vai no carrinho' : 'Usar cupom'}
          </button>
        </article>
      ))}
      <div className="grid">
        {spotlight.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            quantity={cart?.items.find((item) => item.productId === product.id)?.quantity ?? 0}
            onChange={(delta) => changeQuantity(product.id, delta)}
          />
        ))}
      </div>
    </section>
  );
};
