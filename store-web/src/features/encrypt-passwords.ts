const FIELDS = ['password', 'currentPassword', 'newPassword'];
const ALGORITHM = { name: 'RSA-OAEP', hash: 'SHA-256' };

const fromBase64 = (value: string) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
const toBase64 = (bytes: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(bytes)));

export const encryptPasswords = async (authUrl: string, body: object): Promise<object> => {
  if (!Object.keys(body).some((name) => FIELDS.includes(name))) return body;
  const response = await fetch(`${authUrl}/password-key`);
  if (!response.ok) throw new Error('Não foi possível continuar. Tente novamente.');
  const { publicKey } = (await response.json()) as { publicKey: string };
  const key = await crypto.subtle.importKey('spki', fromBase64(publicKey), ALGORITHM, false, ['encrypt']);
  const entries = Object.entries(body).map(async ([name, value]) => [
    name,
    FIELDS.includes(name)
      ? toBase64(await crypto.subtle.encrypt(ALGORITHM, key, new TextEncoder().encode(String(value))))
      : value,
  ]);
  return Object.fromEntries(await Promise.all(entries));
};
