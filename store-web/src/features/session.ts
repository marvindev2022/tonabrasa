import { disablePush } from './push';
import { storage } from './storage';

const PKCE = 'pkce';
const RENEW_MARGIN = 30_000;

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
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

export const keepSession = async (response: Response): Promise<string> => {
  const { accessToken, refreshToken, expiresIn } = (await response.json()) as {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  };
  storage.saveTokens({ accessToken, refreshToken, expiresAt: Date.now() + expiresIn * 1000 });
  return accessToken;
};

const requestTokens = async (grant: object): Promise<string | null> => {
  const response = await post('/token', grant);
  if (!response.ok) {
    if (response.status === 401) storage.saveTokens(null);
    return null;
  }
  return keepSession(response);
};

export const isSignedIn = (): boolean => storage.tokens() !== null;

export const accessToken = (): Promise<string | null> =>
  navigator.locks.request('session', async () => {
    const tokens = storage.tokens();
    if (!tokens) return null;
    if (tokens.expiresAt - RENEW_MARGIN > Date.now()) return tokens.accessToken;
    return requestTokens({ grantType: 'refresh_token', refreshToken: tokens.refreshToken });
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
  storage.saveTokens(null);
  storage.saveCartId(null);
  window.location.assign('/');
};

export const signOut = async (): Promise<void> => {
  await disablePush().catch(() => null);
  const tokens = storage.tokens();
  if (tokens) await post('/logout', { refreshToken: tokens.refreshToken }).catch(() => null);
  forgetSession();
};
