import { Skeleton } from '../../../store-web/src/components/skeleton';
import { useState } from 'react';
import { ProductForm } from '../components/product-form';
import { ProductRow } from '../components/product-row';
import {
  Category,
  createCategory,
  deleteProduct,
  Product,
  ProductData,
  reorderCategories,
  saveProduct,
  updateCategory,
  updateProduct,
  uploadPhoto,
} from '../features/catalog-api';
import { useCatalog } from '../features/use-catalog';
import { confirmDialog, promptDialog } from '../../../store-web/src/features/dialogs';

interface Editing {
  categoryId: string;
  product: Product | null;
}

export const CatalogPage = () => {
  const { catalog, pending, change } = useCatalog();
  const [editing, setEditing] = useState<Editing | null>(null);

  const save = async (data: ProductData, photo: File | null) => {
    const saved = await change(async () => {
      const photoUrl = photo ? await uploadPhoto(photo) : data.photoUrl;
      await saveProduct(editing?.product?.id ?? null, { ...data, photoUrl });
    });
    if (saved) setEditing(null);
  };

  const remove = async (product: Product) => {
    if (await confirmDialog(`Remover ${product.name} do cardápio? Não dá para desfazer.`, 'Remover')) {
      void change(() => deleteProduct(product.id));
    }
  };

  const addSection = async () => {
    const name = await promptDialog('Nome da nova seção');
    if (name) void change(() => createCategory(name));
  };

  const rename = async (category: Category) => {
    const name = await promptDialog('Novo nome da seção', category.name);
    if (name) void change(() => updateCategory(category.id, { name }));
  };

  const move = (index: number, step: -1 | 1) => {
    const ids = catalog?.categories.map((category) => category.id) ?? [];
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    void change(() => reorderCategories(ids));
  };

  return (
    <>
      <>
        {!catalog && <Skeleton />}
        {catalog?.categories.map((category, index) => (
          <section key={category.id} aria-label={category.name}>
            <div className="section-header">
              <h2>
                {category.name}
                {!category.active && <span className="badge">Oculta</span>}
              </h2>
              <button
                type="button"
                className="move"
                aria-label={`Subir ${category.name}`}
                disabled={pending || index === 0}
                onClick={() => move(index, -1)}
              >
                ↑
              </button>
              <button
                type="button"
                className="move"
                aria-label={`Descer ${category.name}`}
                disabled={pending || index === catalog.categories.length - 1}
                onClick={() => move(index, 1)}
              >
                ↓
              </button>
              <button type="button" className="link" onClick={() => rename(category)}>
                Renomear
              </button>
              <button
                type="button"
                className="link"
                onClick={() => void change(() => updateCategory(category.id, { active: !category.active }))}
              >
                {category.active ? 'Ocultar' : 'Mostrar'}
              </button>
              <label className="check">
                <input
                  type="checkbox"
                  checked={category.isSides}
                  disabled={pending}
                  onChange={(event) => void change(() => updateCategory(category.id, { isSides: event.target.checked }))}
                />
                São acompanhamentos
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={category.isByWeight}
                  disabled={pending}
                  onChange={(event) => void change(() => updateCategory(category.id, { isByWeight: event.target.checked }))}
                />
                Vendida por peso (itens de 100 g)
              </label>
            </div>
            {catalog.products
              .filter((product) => product.categoryId === category.id)
              .map((product) => (
                <ProductRow
                  key={product.id}
                  product={product}
                  onFeature={() => void change(() => updateProduct(product.id, { featured: !product.featured }))}
                  onPause={() => void change(() => updateProduct(product.id, { paused: !product.paused }))}
                  onEdit={() => setEditing({ categoryId: category.id, product })}
                  onRemove={() => remove(product)}
                />
              ))}
            <button
              type="button"
              className="button secondary"
              onClick={() => setEditing({ categoryId: category.id, product: null })}
            >
              Adicionar item em {category.name}
            </button>
          </section>
        ))}
        {catalog && (
          <button type="button" className="button" onClick={addSection}>
            Nova seção
          </button>
        )}
      </>
      {editing && catalog && (
        <ProductForm
          catalog={catalog}
          product={editing.product}
          categoryId={editing.categoryId}
          pending={pending}
          onSave={save}
          onClose={() => setEditing(null)}
        >
        </ProductForm>
      )}
    </>
  );
};
