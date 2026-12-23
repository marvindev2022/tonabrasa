import { FormEvent, useState } from 'react';
import { postToAuth } from './auth-api';
import { Authorization, callbackUrl } from './authorization';

const messages: Record<number, string> = {
  400: 'Confira os dados informados.',
  401: 'E-mail ou senha incorretos.',
  409: 'Já existe uma conta com este e-mail.',
  429: 'Muitas tentativas. Aguarde alguns minutos.',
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
    const response = await postToAuth(path, { ...fields, storeId, redirectUri, codeChallenge });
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
