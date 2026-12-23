import { encryptPasswords } from './encrypt-passwords';

const baseUrl = import.meta.env.VITE_AUTH_URL ?? '';

export const postToAuth = (path: string, body: object) =>
  encryptPasswords(baseUrl, body)
    .then((encrypted) =>
      fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(encrypted),
      }),
    )
    .catch(() => null);
