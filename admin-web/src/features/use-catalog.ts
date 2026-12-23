import { useCallback, useEffect, useState } from 'react';
import { useAction } from '../../../store-web/src/features/use-action';
import { Catalog, fetchCatalog } from './catalog-api';

const REFRESH_MS = 5000;

const messages: [RegExp, string][] = [
  [/Not enough stock/, 'Não há estoque suficiente para essa saída.'],
  [/Used in combo: (.*)/, 'Esse item faz parte do combo "$1". Tire do combo antes de remover.'],
  [/Promotion must be lower/, 'O preço promocional precisa ser menor que o preço.'],
  [/Invalid combo items/, 'Um combo não pode conter outro combo.'],
];

const translate = (message: string): string => {
  for (const [pattern, text] of messages) {
    const match = pattern.exec(message);
    if (match) return text.replace('$1', match[1] ?? '');
  }
  return 'Não foi possível salvar. Confira os dados.';
};

export const useCatalog = () => {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const { pending, run } = useAction();

  const refresh = useCallback(async () => setCatalog(await fetchCatalog()), []);

  useEffect(() => {
    const load = () => {
      if (document.visibilityState === 'visible') refresh().catch(() => undefined);
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  const change = (mutation: () => Promise<unknown>) =>
    run(async () => {
      try {
        await mutation();
      } catch (error) {
        throw new Error(translate((error as Error).message), { cause: error });
      }
      await refresh();
    });

  return { catalog, pending, change };
};
