export interface Authorization {
  storeId: string;
  redirectUri: string;
  codeChallenge: string;
  state: string | null;
}

export const readAuthorization = (search: string): Authorization | null => {
  const params = new URLSearchParams(search);
  const storeId = params.get('storeId');
  const redirectUri = params.get('redirectUri');
  const codeChallenge = params.get('codeChallenge');
  if (!storeId || !redirectUri || !codeChallenge) return null;
  return { storeId, redirectUri, codeChallenge, state: params.get('state') };
};

export const screenHref = (search: string, screen: 'login' | 'signup' | 'forgot'): string => {
  const params = new URLSearchParams(search);
  params.set('screen', screen);
  return `?${params}`;
};

export const callbackUrl = ({ redirectUri, state }: Authorization, code: string): string => {
  const url = new URL(redirectUri);
  url.searchParams.set('code', code);
  if (state) url.searchParams.set('state', state);
  return url.toString();
};
