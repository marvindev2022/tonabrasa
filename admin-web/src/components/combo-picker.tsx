import { ComboItem, Product } from '../features/catalog-api';

interface ComboPickerProps {
  items: ComboItem[];
  options: Product[];
  onChange: (items: ComboItem[]) => void;
}

export const ComboPicker = ({ items, options, onChange }: ComboPickerProps) => {
  const nameOf = (productId: string) => options.find(({ id }) => id === productId)?.name;
  const setQuantity = (productId: string, quantity: number) =>
    onChange(items.map((item) => (item.productId === productId ? { productId, quantity } : item)));

  return (
    <fieldset className="combo">
      <legend>Combo (opcional)</legend>
      {items.map(({ productId, quantity }) => (
        <div className="line-row" key={productId}>
          <input
            type="number"
            min={1}
            max={50}
            required
            aria-label={`Quantidade de ${nameOf(productId)}`}
            value={quantity || ''}
            onChange={(event) => setQuantity(productId, Number(event.target.value))}
          />
          <span>{nameOf(productId)}</span>
          <button
            type="button"
            className="link"
            onClick={() => onChange(items.filter((item) => item.productId !== productId))}
          >
            Tirar
          </button>
        </div>
      ))}
      <label className="field">
        Adicionar item ao combo
        <select value="" onChange={(event) => onChange([...items, { productId: event.target.value, quantity: 1 }])}>
          <option value="">Escolha…</option>
          {options
            .filter(({ id }) => !items.some((item) => item.productId === id))
            .map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
        </select>
      </label>
    </fieldset>
  );
};
