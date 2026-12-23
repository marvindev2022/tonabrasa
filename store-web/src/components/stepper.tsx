import { FocusEvent, KeyboardEvent } from 'react';

interface StepperProps {
  label: string;
  quantity: number;
  max?: number;
  disabled?: boolean;
  onChange: (delta: number) => void;
}

const LIMIT = 99;

export const Stepper = ({ label, quantity, max = LIMIT, disabled, onChange }: StepperProps) => {
  const commit = ({ currentTarget }: FocusEvent<HTMLInputElement>) => {
    const typed = currentTarget.value.replace(/\D/g, '');
    const next = typed ? Math.min(Number(typed), max) : quantity;
    currentTarget.value = String(quantity);
    if (next !== quantity) onChange(next - quantity);
  };

  const blurOnEnter = ({ key, currentTarget }: KeyboardEvent<HTMLInputElement>) => {
    if (key === 'Enter') currentTarget.blur();
  };

  return (
    <div className="stepper">
      <button type="button" aria-label={`Remover um ${label}`} disabled={!quantity} onClick={() => onChange(-1)}>
        −
      </button>
      <input
        key={quantity}
        aria-label={`Quantidade de ${label}`}
        inputMode="numeric"
        maxLength={String(max).length}
        defaultValue={quantity}
        disabled={disabled}
        onFocus={({ currentTarget }) => currentTarget.select()}
        onBlur={commit}
        onKeyDown={blurOnEnter}
      />
      <button type="button" aria-label={`Adicionar um ${label}`} disabled={disabled} onClick={() => onChange(1)}>
        +
      </button>
    </div>
  );
};
