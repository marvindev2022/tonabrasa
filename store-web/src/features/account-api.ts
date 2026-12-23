import { request } from './api';
import { encryptPasswords } from './encrypt-passwords';
import { accessToken, keepSession, signIn } from './session';

export interface Profile {
  name: string;
  email: string;
  phone: string | null;
}

export interface Address {
  id: string;
  label: string;
  zipCode: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
  state: string;
  isDefault: boolean;
}

export type AddressInput = Omit<Address, 'id'> & { id: string | null };

const ADDRESS = 'id label zipCode street number complement district city state isDefault';

const messages: Record<number, string> = {
  400: 'Confira os dados informados.',
  403: 'Senha atual incorreta.',
  429: 'Muitas tentativas. Aguarde alguns minutos.',
};

const account = async (path: string, method = 'GET', body?: object): Promise<Response> => {
  const token = await accessToken();
  if (!token) {
    await signIn();
    throw new Error('Entre para continuar.');
  }
  const response = await fetch(`${import.meta.env.VITE_AUTH_URL}/account${path}`, {
    method,
    credentials: 'include',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: body && JSON.stringify(await encryptPasswords(import.meta.env.VITE_AUTH_URL, body)),
  });
  if (!response.ok) {
    throw new Error(messages[response.status] ?? 'Não foi possível concluir. Tente de novo.');
  }
  return response;
};

export const fetchProfile = async () => (await (await account('')).json()) as Profile;

export const updateProfile = async (profile: { name: string; phone: string }) =>
  (await (await account('', 'PATCH', profile)).json()) as Profile;

export const changePassword = async (passwords: { currentPassword: string; newPassword: string }) =>
  keepSession(await account('/password', 'POST', passwords));

export const signOutEverywhere = () => account('/sign-out-everywhere', 'POST');

export const deleteAccount = async (password: string) => {
  const token = await accessToken();
  await account('/delete', 'POST', { password });
  await request('mutation { deleteMyData }', {}, token);
};

export const fetchAddresses = async () =>
  (await request<{ myAddresses: Address[] }>(`{ myAddresses { ${ADDRESS} } }`)).myAddresses;

export const saveAddress = async (input: AddressInput) =>
  (
    await request<{ saveAddress: Address[] }>(
      `mutation ($input: AddressInput!) { saveAddress(input: $input) { ${ADDRESS} } }`,
      { input },
    )
  ).saveAddress;

export const deleteAddress = async (id: string) =>
  (
    await request<{ deleteAddress: Address[] }>(
      `mutation ($id: ID!) { deleteAddress(id: $id) { ${ADDRESS} } }`,
      { id },
    )
  ).deleteAddress;
