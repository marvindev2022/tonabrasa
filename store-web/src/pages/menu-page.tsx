import { Skeleton } from '../components/skeleton';
import { ClosedNotice } from '../components/closed-notice';
import { useStoreInfo } from '../features/store-info';
import { useStoreStatusToast } from '../features/use-store-status-toast';
import { Footer } from '../components/footer';
import { Hero } from '../components/hero';
import { ProductCard } from '../components/product-card';
import { Showcase } from '../components/showcase';
import { WeightBuilder } from '../components/weight-builder';
import { Rail } from '../components/rail';
import { useActiveSection } from '../features/use-active-section';
import { cartLink } from '../features/account-modal';
import { formatMoney } from '../features/money';
import { Store } from '../features/use-store';

export const MenuPage = ({ menu, cart, error, changeQuantity }: Store) => {
  const info = useStoreInfo();
  useStoreStatusToast(info);
  const count = cart?.items.reduce((total, item) => total + item.quantity, 0) ?? 0;
  const sections = menu ?? [];
  const activeSection = useActiveSection(sections.map((section) => section.id));

  return (
    <>
      <Rail info={info} count={count} />
      <Hero />
      <main className="page" id="cardapio">
        <ClosedNotice info={info} />
        <Showcase sections={sections} cart={cart} changeQuantity={changeQuantity} />
        <h2 className="menu-title">Escolha seu pecado</h2>
        <nav className="tabs" aria-label="Categorias">
          {sections.map((category) => (
            <a key={category.id} href={`#${category.id}`} aria-current={category.id === activeSection ? 'location' : undefined}>
              {category.name}
            </a>
          ))}
        </nav>
        {!menu && error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {!menu && !error && <Skeleton />}
        {sections.map((category) => (
          <section key={category.id} id={category.id}>
            <h2>{category.name}</h2>
            {category.isByWeight ? (
              <WeightBuilder
                cuts={category.products}
                sides={sections.filter((section) => section.isSides).flatMap((section) => section.products)}
                cart={cart}
                changeQuantity={changeQuantity}
              />
            ) : (
              <div className="grid">
                {category.products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    quantity={cart?.items.find((item) => item.productId === product.id)?.quantity ?? 0}
                    onChange={(delta) => changeQuantity(product.id, delta)}
                  />
                ))}
              </div>
            )}
          </section>
        ))}
        {count > 0 && (
          <a className="button cart-bar" href={cartLink}>
            <span>
              Ver carrinho · {count} {count === 1 ? 'item' : 'itens'}
            </span>
            <span>{formatMoney(cart?.totalCents ?? 0)}</span>
          </a>
        )}
      </main>
      <Footer />
    </>
  );
};
