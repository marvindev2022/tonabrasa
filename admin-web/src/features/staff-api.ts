import { encryptPasswords } from '../../../store-web/src/features/encrypt-passwords';
import { request } from '../../../store-web/src/features/api';
import { accessToken } from '../../../store-web/src/features/session';

export interface Staff {
  id: string;
  name: string;
  email: string;
  role: 'store_staff' | 'courier';
}

const call = async (path: string, method: string, body?: object) => {
  const token = await accessToken();
  const response = await fetch(`${import.meta.env.VITE_AUTH_URL}/staff${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, ...(body && { 'content-type': 'application/json' }) },
    body: body && JSON.stringify(await encryptPasswords(import.meta.env.VITE_AUTH_URL, body)),
  });
  if (!response.ok) throw new Error(response.status === 409 ? 'Já existe uma conta com este e-mail.' : 'Não foi possível salvar.');
  return response;
};

export const fetchStaff = async () => (await (await call('', 'GET')).json()) as Staff[];

export const createStaff = (input: Omit<Staff, 'id'> & { password: string }) => call('', 'POST', input);

export const removeStaff = (id: string) => call(`/${id}`, 'DELETE');

export const referCourier = async (email: string, referrerId: string) => {
  const friend = (await fetchStaff()).find((person) => person.email === email.trim().toLowerCase());
  if (!friend) return;
  await request(
    'mutation ($courierId: ID!, $referrerId: ID!, $friendName: String!) { referCourier(courierId: $courierId, referrerId: $referrerId, friendName: $friendName) }',
    { courierId: friend.id, referrerId, friendName: friend.name },
  );
};
