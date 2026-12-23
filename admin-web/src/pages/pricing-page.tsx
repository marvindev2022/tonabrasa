import { useState } from 'react';
import { Skeleton } from '../../../store-web/src/components/skeleton';
import { PriceRow } from '../components/price-row';
import { updateProduct } from '../features/catalog-api';
import { costOf, healthLabels, healthOf, metricsOf } from '../features/pricing';
import { useCatalog } from '../features/use-catalog';

const TARGET_KEY = 'targetCmv';
const DEFAULT_TARGET = 35;

export const PricingPage = () => {
  const { catalog, pending, change } = useCatalog();
  const [target, setTarget] = useState(Number(localStorage.getItem(TARGET_KEY)) || DEFAULT_TARGET);

  if (!catalog) return <Skeleton />;

  const changeTarget = (value: number) => {
    setTarget(value);
    localStorage.setItem(TARGET_KEY, String(value));
  };

  const healths = catalog.products.map((product) => {
    const cost = costOf(product, catalog.products);
    const cmv = cost === null || !product.priceCents ? null : metricsOf(product.priceCents, cost).cmv;
    return healthOf(cmv, target || DEFAULT_TARGET);
  });

  return (
    <>
      <ul className="health-summary">
        {(Object.keys(healthLabels) as (keyof typeof healthLabels)[]).map((health) => (
          <li key={health} className={`health-${health}`}>
            <strong>{healths.filter((item) => item === health).length}</strong> {healthLabels[health]}
          </li>
        ))}
      </ul>
      <dl className="glossary">
        <div>
          <dt>CMV</dt>
          <dd>Quanto do preço vai embora no custo do item. Custou R$ 10 e vende por R$ 30: CMV de 33%. Quanto menor, melhor.</dd>
        </div>
        <div>
          <dt>Margem bruta</dt>
          <dd>O que sobra do preço depois do custo. No mesmo exemplo: R$ 20, ou 67%. Ainda paga aluguel, gás e equipe.</dd>
        </div>
        <div>
          <dt>Markup</dt>
          <dd>Por quantas vezes o custo foi multiplicado. De R$ 10 para R$ 30: 3×. Não é o mesmo que margem.</dd>
        </div>
      </dl>
      <label className="field target">
        CMV que você quer (%): a sugestão de preço parte dele
        <input type="number" min={10} max={80} value={target} onChange={(event) => changeTarget(Number(event.target.value))} />
      </label>
      <p className="muted">Na compra, informe quanto você paga por unidade, quilo, litro ou pacote. Na porção, o peso cru que vai em cada venda, já contando as aparas.</p>
      <p className="muted">
        Verde: CMV até a sua meta. Amarelo: até 10 pontos acima. Vermelho: mais que isso.
      </p>
      <p className="muted">Em alimentação costuma-se mirar entre 25% e 40%. Clique no preço sugerido para usar, ajuste se quiser e salve.</p>
      {catalog.categories.map((category) => (
        <section key={category.id} aria-label={category.name}>
          <h2>{category.name}</h2>
          <div className="price-table">
            <table>
              <thead>
                <tr>
                  {['Item', 'Compra (R$)', 'Porção', 'Rende', 'Custo', 'Preço (R$)', 'CMV', 'Margem', 'Markup', 'Sugerido', ''].map((title) => (
                    <th key={title} scope="col">
                      {title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {catalog.products
                  .filter((product) => product.categoryId === category.id)
                  .map((product) => (
                    <PriceRow
                      key={product.id}
                      product={product}
                      costCents={costOf(product, catalog.products)}
                      targetCmv={target || DEFAULT_TARGET}
                      pending={pending}
                      onSave={(changes) => void change(() => updateProduct(product.id, changes))}
                    />
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
};
