import { FormEvent, useEffect, useRef } from 'react';
import { Field } from '../../../store-web/src/components/field';
import { Product } from '../features/catalog-api';
import { MovementType, NewMovement } from '../features/management-api';
import { closeOnBackdrop } from '../../../store-web/src/features/backdrop';

export const movementLabels = {
  entry: 'Entrada',
  exit: 'Saída',
  loss: 'Perda',
  adjustment: 'Ajuste',
  sale: 'Venda',
  return: 'Devolução',
};

interface MovementFormProps {
  product: Product;
  pending: boolean;
  onSave: (movement: NewMovement, minStock: number | null) => void;
  onClose: () => void;
}

export const MovementForm = ({ product, pending, onSave, onClose }: MovementFormProps) => {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const minStock = String(data.get('minStock'));
    onSave(
      {
        productId: product.id,
        type: String(data.get('type')) as MovementType,
        quantity: Number(data.get('quantity')),
        note: String(data.get('note')),
      },
      minStock ? Number(minStock) : null,
    );
  };

  return (
    <dialog ref={dialog} className="modal" aria-label="Movimentar estoque" onClose={onClose} onMouseDown={closeOnBackdrop(onClose)}>
      <form className="item-form" onSubmit={submit}>
        <header className="modal-header">
          <h1>{product.name}</h1>
          <button type="button" className="close" aria-label="Fechar" onClick={onClose}>
            ×
          </button>
        </header>
        <p className="muted">
          {product.stockQty === null ? 'Sem controle de estoque. Uma entrada passa a controlar.' : `Em estoque: ${product.stockQty}`}
        </p>
        <label className="field">
          Movimento
          <select name="type" defaultValue="entry">
            <option value="entry">Entrada (chegou mercadoria)</option>
            <option value="exit">Saída (uso ou retirada)</option>
            <option value="loss">Perda (estragou ou quebrou)</option>
            <option value="adjustment">Ajuste (contagem real)</option>
          </select>
        </label>
        <Field label="Quantidade" name="quantity" type="number" min={0} required />
        <Field label="Observação" name="note" maxLength={200} />
        <Field label="Avisar quando chegar a (mínimo)" name="minStock" type="number" min={0} defaultValue={product.minStock ?? ''} />
        <button type="submit" className="button" disabled={pending}>
          Registrar
        </button>
      </form>
    </dialog>
  );
};
