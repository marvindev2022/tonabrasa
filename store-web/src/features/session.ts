import { disablePush } from './push';
import { storage } from './storage';

const PKCE = 'pkce';
const RENEW_MARGIN = 30_000;

let current: { accessToken: string; expiresAt: number } | null = null;

const redirectUri = () => `${window.location.origin}/callback`;

const base64Url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const randomValue = () => base64Url(crypto.getRandomValues(new Uint8Array(32)));

export const challengeOf = async (verifier: string): Promise<string> =>
  base64Url(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))),
  );

const post = (path: string, body: object) =>
  fetch(`${import.meta.env.VITE_AUTH_URL}${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

const dropSession = () => {
  current = null;
  storage.saveSignedIn(false);
};

export const keepSession = async (response: Response): Promise<string> => {
  const { accessToken, expiresIn } = (await response.json()) as {
    accessToken: string;
    expiresIn: number;
  };
  current = { accessToken, expiresAt: Date.now() + expiresIn * 1000 };
  storage.saveSignedIn(true);
  return accessToken;
};

const requestTokens = async (grant: object): Promise<string | null> => {
  const response = await post('/token', grant);
  if (!response.ok) {
    if (response.status === 401) dropSession();
    return null;
  }
  return keepSession(response);
};

export const isSignedIn = (): boolean => storage.signedIn();

export const accessToken = (): Promise<string | null> =>
  navigator.locks.request('session', async () => {
    if (!storage.signedIn()) return null;
    if (current && current.expiresAt - RENEW_MARGIN > Date.now()) return current.accessToken;
    return requestTokens({ grantType: 'refresh_token' });
  });

export const signIn = async (): Promise<void> => {
  const verifier = randomValue();
  const state = randomValue();
  sessionStorage.setItem(PKCE, JSON.stringify({ verifier, state }));
  const params = new URLSearchParams({
    storeId: import.meta.env.VITE_STORE_ID,
    redirectUri: redirectUri(),
    codeChallenge: await challengeOf(verifier),
    state,
  });
  window.location.assign(`${import.meta.env.VITE_LOGIN_URL}?${params}`);
};

export const completeSignIn = async (search: string): Promise<boolean> => {
  const params = new URLSearchParams(search);
  const saved = JSON.parse(sessionStorage.getItem(PKCE) ?? 'null') as {
    verifier: string;
    state: string;
  } | null;
  sessionStorage.removeItem(PKCE);
  const code = params.get('code');
  if (!saved || !code || params.get('state') !== saved.state) return false;
  const token = await requestTokens({
    grantType: 'authorization_code',
    code,
    codeVerifier: saved.verifier,
    redirectUri: redirectUri(),
  });
  return token !== null;
};

export const forgetSession = () => {
  dropSession();
  storage.saveCartId(null);
  storage.saveCartLines(null);
  window.location.assign('/');
};

export const signOut = async (): Promise<void> => {
  await disablePush().catch(() => null);
  if (storage.signedIn()) await post('/logout', {}).catch(() => null);
  forgetSession();
};
