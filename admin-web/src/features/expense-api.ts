import { request } from '../../../store-web/src/features/api';

export interface Expense {
  id: string;
  name: string;
  kind: 'fixed' | 'variable';
  value: number;
}

export const fetchExpenses = async () =>
  (await request<{ expenses: Expense[] }>('{ expenses { id name kind value } }')).expenses;

export const addExpense = ({ name, kind, value }: Omit<Expense, 'id'>) =>
  request('mutation ($name: String!, $kind: String!, $value: Int!) { addExpense(name: $name, kind: $kind, value: $value) }', {
    name,
    kind,
    value,
  });

export const deleteExpense = (id: string) =>
  request('mutation ($id: String!) { deleteExpense(id: $id) }', { id });
