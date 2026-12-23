import { FormEvent, useState } from 'react';
import { Authorization, callbackUrl } from './authorization';

const messages: Record<number, string> = {
  400: 'Confira os dados informados.',
  401: 'E-mail ou senha incorretos.',
  409: 'Já existe uma conta com este e-mail.',
  429: 'Muitas tentativas. Aguarde um minuto.',
};

const fallbackMessage = 'Não foi possível continuar. Tente novamente.';

export const useAuthorize = (path: '/login' | '/register', authorization: Authorization) => {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    const { storeId, redirectUri, codeChallenge } = authorization;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...fields, storeId, redirectUri, codeChallenge }),
    }).catch(() => null);
    if (!response?.ok) {
      setError(messages[response?.status ?? 0] ?? fallbackMessage);
      setPending(false);
      return;
    }
    const { code } = (await response.json()) as { code: string };
    window.location.assign(callbackUrl(authorization, code));
  };

  return { submit, error, pending };
};
