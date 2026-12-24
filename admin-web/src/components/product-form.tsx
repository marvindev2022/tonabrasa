import { FormEvent, useEffect, useRef, useState } from 'react';
import { Field } from '../../../store-web/src/components/field';
import { Catalog, Product, ProductData } from '../features/catalog-api';
import { fromCents, toCents } from '../features/price';
import { ComboPicker } from './combo-picker';
import { closeOnBackdrop } from '../../../store-web/src/features/backdrop';

interface ProductFormProps {
  catalog: Catalog;
  product: Product | null;
  categoryId: string;
  pending: boolean;
  onSave: (data: ProductData, photo: File | null) => void;
  onClose: () => void;
}

const MONEY = '\\d{1,6}([.,]\\d{1,2})?';

export const ProductForm = (props: ProductFormProps) => {
  const { catalog, product, categoryId, pending, onSave, onClose } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const [comboItems, setComboItems] = useState(product?.comboItems ?? []);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name));
    const photo = data.get('photo') as File;
    onSave(
      {
        categoryId: text('categoryId'),
        name: text('name'),
        description: text('description'),
        highlight: text('highlight'),
        photoUrl: product?.photoUrl ?? null,
        priceCents: toCents(text('price')),
        promoPriceCents: text('promo') ? toCents(text('promo')) : null,
        dailyLimit: text('dailyLimit') ? Number(text('dailyLimit')) : null,
        featured: data.has('featured'),
        minStock: product?.minStock ?? null,
        costCents: !comboItems.length && text('cost') ? toCents(text('cost')) : null,
        sidesIncluded: Number(text('sides')),
        comboItems,
      },
      photo.size ? photo : null,
    );
  };

  return (
    <dialog ref={dialog} className="modal" aria-label="Item do cardápio" onClose={onClose} onMouseDown={closeOnBackdrop(onClose)}>
      <form className="item-form" onSubmit={submit}>
        <header className="modal-header">
          <h1>{product?.id ? 'Editar item' : 'Novo item'}</h1>
          <button type="button" className="close" aria-label="Fechar" onClick={onClose}>
            ×
          </button>
        </header>
        <Field label="Nome" name="name" defaultValue={product?.name} required minLength={2} maxLength={80} />
        <label className="field">
          Seção
          <select name="categoryId" defaultValue={product?.categoryId ?? categoryId}>
            {catalog.categories.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <Field label="Descrição" name="description" defaultValue={product?.description} maxLength={500} />
        <Field label="Frase curta (ex.: Na brasa agora)" name="highlight" defaultValue={product?.highlight} maxLength={60} />
        <Field label="Preço (R$)" name="price" inputMode="decimal" pattern={MONEY} defaultValue={fromCents(product?.priceCents ?? null)} required />
        <Field label="Preço promocional (vazio = sem promoção)" name="promo" inputMode="decimal" pattern={MONEY} defaultValue={fromCents(product?.promoPriceCents ?? null)} />
        {comboItems.length ? (
          <p className="muted">O custo é somado dos itens do combo. Veja o valor e o preço sugerido em Preço e margem.</p>
        ) : (
          <Field label="Custo para você (R$, o cliente não vê)" name="cost" inputMode="decimal" pattern={MONEY} defaultValue={fromCents(product?.costCents ?? null)} />
        )}
        <Field label="Acompanhamentos inclusos (0 = nenhum)" name="sides" type="number" min={0} max={5} defaultValue={product?.sidesIncluded ?? 0} required />
        <Field label="Quantos pode vender por dia (vazio = sem limite)" name="dailyLimit" type="number" min={0} defaultValue={product?.dailyLimit ?? ''} />
        <Field label={product?.photoUrl ? 'Trocar foto' : 'Foto'} name="photo" type="file" accept="image/*" />
        <label className="check">
          <input type="checkbox" name="featured" defaultChecked={product?.featured} />
          Destaque no topo do site
        </label>
        <ComboPicker
          items={comboItems}
          options={catalog.products.filter((other) => other.id !== product?.id && !other.comboItems.length)}
          onChange={setComboItems}
        />
        <button type="submit" className="button" disabled={pending}>
          Salvar
        </button>
      </form>
    </dialog>
  );
};
