import { FormEvent, useState } from 'react';
import { postToAuth } from './auth-api';

export const usePassword = (path: string, extra: Record<string, string>) => {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    const response = await postToAuth(path, { ...Object.fromEntries(new FormData(event.currentTarget)), ...extra });
    setPending(false);
    if (response?.ok) return setDone(true);
    if (response?.status === 401) return setError('Esse link venceu. Peça um novo.');
    if (response?.status === 429) return setError('Muitas tentativas. Aguarde alguns minutos.');
    setError('Não foi possível continuar. Tente novamente.');
  };

  return { submit, error, pending, done };
};
