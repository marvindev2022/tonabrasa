import { useState } from 'react';
import { Skeleton } from '../../../store-web/src/components/skeleton';
import { formatMoney } from '../../../store-web/src/features/money';
import { PriceRow } from '../components/price-row';
import { updateProduct } from '../features/catalog-api';
import { compositionOf, costOf, defaultTargetOf, healthLabels, healthOf, metricsOf, priceFixes } from '../features/pricing';
import { useCatalog } from '../features/use-catalog';
import { confirmDialog } from '../../../store-web/src/features/dialogs';

const targetKey = (categoryId: string) => `targetCmv:${categoryId}`;

export const PricingPage = () => {
  const { catalog, pending, change } = useCatalog();
  const [targets, setTargets] = useState<Record<string, number>>({});

  if (!catalog) return <Skeleton />;

  const targetOf = (categoryId: string) =>
    targets[categoryId] ||
    Number(localStorage.getItem(targetKey(categoryId))) ||
    defaultTargetOf(catalog.categories.find(({ id }) => id === categoryId)?.name ?? '');

  const changeTarget = (categoryId: string, value: number) => {
    setTargets((current) => ({ ...current, [categoryId]: value }));
    localStorage.setItem(targetKey(categoryId), String(value));
  };

  const healths = catalog.products.map((product) => {
    const cost = costOf(product, catalog.products);
    const cmv = cost === null || !product.priceCents ? null : metricsOf(product.priceCents, cost).cmv;
    return healthOf(cmv, targetOf(product.categoryId));
  });

  const fixes = priceFixes(catalog.products, targetOf);

  const applyFixes = async () => {
    const list = fixes.map(({ name, fromCents, priceCents }) => `${name}: ${formatMoney(fromCents)} → ${formatMoney(priceCents)}`);
    if (!(await confirmDialog(`Mudar estes preços?\n\n${list.join('\n')}`, 'Mudar preços'))) return;
    void change(async () => {
      for (const { id, priceCents } of fixes) await updateProduct(id, { priceCents });
    });
  };

  return (
    <>
      <ul className="health-summary">
        {(Object.keys(healthLabels) as (keyof typeof healthLabels)[]).map((health) => (
          <li key={health} className={`health-${health}`}>
            <strong>{healths.filter((item) => item === health).length}</strong> {healthLabels[health]}
          </li>
        ))}
      </ul>
      {fixes.length > 0 && (
        <button type="button" className="button" disabled={pending} onClick={applyFixes}>
          Aplicar preço sugerido em {fixes.length} {fixes.length === 1 ? 'item' : 'itens'}
        </button>
      )}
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
      <p className="muted">Na compra, informe quanto você paga por unidade, quilo, litro ou pacote. Na porção, o peso cru que vai em cada venda, já contando as aparas.</p>
      <p className="muted">
        Cada categoria tem a própria meta, porque refrigerante e carne custam mais que drink e acompanhamento. Verde: CMV até a meta. Amarelo: até 10 pontos acima. Vermelho: mais que isso.
      </p>
      <p className="muted">Em alimentação costuma-se mirar entre 25% e 40%. Clique no preço sugerido para usar, ajuste se quiser e salve.</p>
      {catalog.categories.map((category) => (
        <section key={category.id} aria-label={category.name}>
          <h2>{category.name}</h2>
          <label className="field target">
            Meta de CMV (%)
            <input type="number" min={10} max={80} value={targetOf(category.id)} onChange={(event) => changeTarget(category.id, Number(event.target.value))} />
          </label>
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
                      key={`${product.id}:${product.priceCents}`}
                      product={product}
                      costCents={costOf(product, catalog.products)}
                      composition={compositionOf(product, catalog.products)}
                      targetCmv={targetOf(category.id)}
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
