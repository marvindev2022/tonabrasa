import { useCallback, useEffect, useState } from 'react';
import { useAction } from '../../../store-web/src/features/use-action';
import { fetchStore } from './store-api';

export const useStoreSettings = () => {
  const [store, setStore] = useState<Awaited<ReturnType<typeof fetchStore>> | null>(null);
  const action = useAction();

  const refresh = useCallback(async () => setStore(await fetchStore()), []);

  useEffect(() => {
    refresh().catch(() => undefined);
  }, [refresh]);

  const change = (mutation: () => Promise<unknown>) =>
    action.run(async () => {
      try {
        await mutation();
      } catch (error) {
        throw new Error('Não foi possível salvar. Confira os campos.', { cause: error });
      }
      await refresh();
    }, 'Salvo.');

  return { store, pending: action.pending, change };
};
