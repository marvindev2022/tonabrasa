import { FormEvent } from 'react';
import { Field } from '../../../store-web/src/components/field';
import { formatMoney } from '../../../store-web/src/features/money';
import { Expense } from '../features/expense-api';
import { toCents } from '../features/price';

interface ExpenseListProps {
  kind: Expense['kind'];
  expenses: Expense[];
  pending: boolean;
  onAdd: (expense: Omit<Expense, 'id'>) => Promise<boolean>;
  onRemove: (id: string) => void;
}

const texts = {
  fixed: { title: 'Custos fixos (por mês)', field: 'Valor por mês (R$)', example: 'Aluguel, luz, salários, internet' },
  variable: { title: 'Custos variáveis (% da venda)', field: 'Percentual (%)', example: 'Taxa do cartão, imposto, embalagem' },
};

const describeValue = ({ kind, value }: Expense) =>
  kind === 'fixed' ? formatMoney(value) : `${(value / 100).toLocaleString('pt-BR')}%`;

export const ExpenseList = ({ kind, expenses, pending, onAdd, onRemove }: ExpenseListProps) => {
  const { title, field, example } = texts[kind];

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const saved = await onAdd({ kind, name: String(data.get('name')), value: toCents(String(data.get('value'))) });
    if (saved) form.reset();
  };

  return (
    <section aria-label={title}>
      <h2>{title}</h2>
      <p className="muted">{example}</p>
      <form className="coupon-form" onSubmit={submit}>
        <Field label="Nome" name="name" required minLength={2} maxLength={60} />
        <Field label={field} name="value" inputMode="decimal" pattern="\d{1,7}([.,]\d{1,2})?" required />
        <button type="submit" className="button" disabled={pending}>
          Adicionar
        </button>
      </form>
      <ul className="customers">
        {expenses
          .filter((expense) => expense.kind === kind)
          .map((expense) => (
            <li key={expense.id} className="line-row">
              <span>{expense.name}</span>
              <span>{describeValue(expense)}</span>
              <button type="button" className="link" disabled={pending} onClick={() => onRemove(expense.id)}>
                Remover
              </button>
            </li>
          ))}
      </ul>
    </section>
  );
};
