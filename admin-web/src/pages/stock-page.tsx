import { Skeleton } from '../../../store-web/src/components/skeleton';
import { useEffect, useState } from 'react';
import { MovementForm, movementLabels } from '../components/movement-form';
import { Product, updateProduct } from '../features/catalog-api';
import { fetchMovements, Movement, moveStock, NewMovement } from '../features/management-api';
import { isLow, tracksStock } from '../features/stock';
import { useCatalog } from '../features/use-catalog';

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

const situationOf = (product: Product): string => {
  if (product.dailyLimit !== null) return `Limite do dia: restam ${product.stockQty} de ${product.dailyLimit}`;
  if (product.stockQty === null) return 'Sem controle';
  if (product.stockQty === 0) return 'Esgotado';
  return `${product.stockQty} em estoque${isLow(product) ? ' · acabando' : ''}`;
};

export const StockPage = () => {
  const { catalog, pending, change } = useCatalog();
  const [movements, setMovements] = useState<Movement[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);

  useEffect(() => {
    fetchMovements().then(setMovements, () => undefined);
  }, [catalog]);

  const save = async (movement: NewMovement, minStock: number | null) => {
    const saved = await change(async () => {
      await moveStock(movement);
      await updateProduct(movement.productId, { minStock });
    });
    if (saved) setSelected(null);
  };

  return (
    <>
      <section className="panel" aria-label="Estoque">
        <h2>Estoque</h2>
        {!catalog && <Skeleton />}
        {catalog?.products
          .filter((product) => !product.comboItems.length)
          .map((product) => (
            <div className="line-row stock-row" key={product.id}>
              <span>
                <b>{product.name}</b>
                <small className={isLow(product) ? 'error' : 'muted'}>{situationOf(product)}</small>
              </span>
              {tracksStock(product) && (
                <button type="button" className="link" onClick={() => setSelected(product)}>
                  Movimentar
                </button>
              )}
            </div>
          ))}
      </section>
      <section className="panel" aria-label="Movimentações">
        <h2>Movimentações</h2>
        {movements.length === 0 && <p className="muted">Nenhuma movimentação ainda.</p>}
        {movements.map((movement) => (
          <p className="line-row" key={movement.id}>
            <span>
              {dateTime.format(new Date(movement.createdAt))} · {movementLabels[movement.type]} · {movement.productName}
              {movement.note && ` · ${movement.note}`}
            </span>
            <b>{movement.quantity > 0 ? `+${movement.quantity}` : movement.quantity}</b>
          </p>
        ))}
      </section>
      {selected && (
        <MovementForm product={selected} pending={pending} onSave={save} onClose={() => setSelected(null)}>
        </MovementForm>
      )}
    </>
  );
};
