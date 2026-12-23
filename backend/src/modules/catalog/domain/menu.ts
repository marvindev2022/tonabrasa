import { Category } from './category.js';
import { availabilityOf, contentsOf, describePortion, effectivePrice, Product } from './product.js';

const LOW_STOCK = 5;

export const buildMenu = (categories: Category[], products: Product[]) =>
  categories
    .filter((category) => category.active)
    .map(({ id, name, isSides, isByWeight }) => ({
      id,
      name,
      isSides,
      isByWeight,
      products: products
        .filter((product) => product.categoryId === id && product.active)
        .map((product) => {
          const components = product.comboItems.map(({ productId, quantity }) => {
            const part = products.find((other) => other.id === productId)!;
            const partCategory = categories.find((other) => other.id === part.categoryId)!;
            return { quantity, product: { ...part, category: partCategory } };
          });
          const { onSale, stockQty } = availabilityOf({ ...product, active: true }, components);
          return {
            id: product.id,
            name: product.name,
            description: describePortion(product),
            highlight: product.highlight,
            photoUrl: product.photoUrl,
            featured: product.featured,
            sidesIncluded: product.sidesIncluded,
            contents: contentsOf(components),
            priceCents: effectivePrice(product),
            originalPriceCents: product.promoPriceCents === null ? null : product.priceCents,
            soldOut: !onSale || stockQty === 0,
            lowStock: stockQty !== null && stockQty <= LOW_STOCK ? stockQty : null,
          };
        }),
    }))
    .filter((category) => category.products.length > 0);
