import { FormEvent, useState } from 'react';

export const usePassword = (path: string, extra: Record<string, string>) => {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...Object.fromEntries(new FormData(event.currentTarget)), ...extra }),
    }).catch(() => null);
    setPending(false);
    if (response?.ok) return setDone(true);
    if (response?.status === 401) return setError('Esse link venceu. Peça um novo.');
    if (response?.status === 429) return setError('Muitas tentativas. Aguarde um minuto.');
    setError('Não foi possível continuar. Tente novamente.');
  };

  return { submit, error, pending, done };
};
