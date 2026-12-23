import { useEffect, useState } from 'react';
import { Skeleton } from '../../../store-web/src/components/skeleton';
import { formatMoney } from '../../../store-web/src/features/money';
import { Audience } from '../components/audience';
import { Coupons } from '../components/coupons';
import { PeriodPicker } from '../components/period-picker';
import { ProductForm } from '../components/product-form';
import { Product, ProductData, saveProduct, uploadPhoto } from '../features/catalog-api';
import { couponOffer } from '../features/coupon';
import { findOpportunities } from '../features/opportunities';
import { CustomerInsights, fetchCustomerInsights } from '../features/customer-api';
import { lapsedFans, Suggestion, suggestPromotions } from '../features/promotions';
import { useCoupons } from '../features/use-coupons';
import { useCatalog } from '../features/use-catalog';
import { useReport } from '../features/use-report';

const comboOf = ({ best, slow, priceCents, promoPriceCents, costCents }: Suggestion): Product => ({
  id: '',
  categoryId: best.categoryId,
  name: `${best.name} + ${slow.name}`.slice(0, 80),
  description: `${best.name} acompanhado de ${slow.name}.`,
  highlight: 'Promoção',
  photoUrl: best.photoUrl,
  priceCents,
  promoPriceCents: promoPriceCents < priceCents ? promoPriceCents : null,
  dailyLimit: null,
  featured: true,
  minStock: null,
  costCents,
  sidesIncluded: best.sidesIncluded,
  comboItems: [
    { productId: best.id, quantity: 1 },
    { productId: slow.id, quantity: 1 },
  ],
  paused: false,
  stockQty: null,
  purchaseUnit: 'un',
  purchaseCents: null,
  portionSize: 1,
  packSize: 1,
});

export const PromotionsPage = () => {
  const [days, setDays] = useState(30);
  const [insights, setInsights] = useState<CustomerInsights>({ slots: [], customers: [] });
  const [draft, setDraft] = useState<Product | null>(null);
  const report = useReport(days);
  const coupons = useCoupons();
  const { catalog, pending, change } = useCatalog();

  useEffect(() => {
    void fetchCustomerInsights(90).then(setInsights, () => undefined);
  }, []);

  if (!report || !catalog) return <Skeleton shape="metrics" />;

  const create = async (data: ProductData, photo: File | null) => {
    const saved = await change(async () => {
      const photoUrl = photo ? await uploadPhoto(photo) : data.photoUrl;
      await saveProduct(null, { ...data, photoUrl });
    });
    if (saved) setDraft(null);
  };

  return (
    <>
      <Coupons {...coupons} />
      <h2>Quem chamar</h2>
      <ul className="customers">
        {findOpportunities(insights.slots, insights.customers).map(({ id, title, reason, offer, audience }) => (
          <li key={id} className="row">
            <div className="row-info">
              <strong>{title}</strong>
              <span className="muted">{reason}</span>
              <Audience summary={`${audience.length} ${audience.length === 1 ? 'cliente' : 'clientes'}`} customers={audience} offer={offer + couponOffer(coupons.coupons)} />
            </div>
          </li>
        ))}
      </ul>
      <h2>Combos para girar o estoque parado</h2>
      <PeriodPicker days={days} onChange={setDays} />
      <p className="muted">
        Cada sugestão junta um campeão de vendas com um item que quase não saiu, com 30% de desconto no item parado.
      </p>
      <ul className="customers">
        {suggestPromotions(catalog, report.products).map((suggestion) => {
          const { best, slow, bestSold, slowSold, priceCents, promoPriceCents, costCents } = suggestion;
          const fans = lapsedFans(insights.customers, best.name);
          return (
            <li key={best.id} className="row">
              <div className="row-info">
                <strong>
                  {best.name} + {slow.name}
                </strong>
                <span>
                  <s className="muted">{formatMoney(priceCents)}</s> {formatMoney(promoPriceCents)}
                </span>
                <span className="muted">
                  {best.name} saiu {bestSold}× · {slow.name} saiu {slowSold}×
                </span>
                <span className="muted">
                  {costCents === null
                    ? 'Sem custo cadastrado: confira a margem antes de publicar.'
                    : `Sobra ${formatMoney(promoPriceCents - costCents)} por combo.`}
                </span>
                {fans.length > 0 && (
                  <Audience
                    summary={`${fans.length} ${fans.length === 1 ? 'cliente que gostava' : 'clientes que gostavam'} de ${best.name} há mais de 30 dias sem comprar`}
                    customers={fans}
                    offer={`Saudade de você. ${best.name} + ${slow.name} por ${formatMoney(promoPriceCents)}.`}
                  />
                )}
              </div>
              <button type="button" className="button" onClick={() => setDraft(comboOf(suggestion))}>
                Criar combo
              </button>
            </li>
          );
        })}
      </ul>
      {draft && (
        <ProductForm
          catalog={catalog}
          product={draft}
          categoryId={draft.categoryId}
          pending={pending}
          onSave={create}
          onClose={() => setDraft(null)}
        />
      )}
    </>
  );
};
