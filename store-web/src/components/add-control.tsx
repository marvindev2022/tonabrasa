import { Stepper } from './stepper';

interface AddControlProps {
  label: string;
  quantity: number;
  max?: number;
  soldOut: boolean;
  onChange: (delta: number) => void;
}

export const AddControl = ({ label, quantity, max, soldOut, onChange }: AddControlProps) => {
  if (soldOut) return <span className="sold-out">Esgotado</span>;
  if (quantity) return <Stepper label={label} quantity={quantity} max={max} onChange={onChange} />;
  return (
    <button type="button" className="add" aria-label={`Adicionar um ${label}`} onClick={() => onChange(1)}>
      Quero
    </button>
  );
};
