import { showToast } from './toast';
import { useState } from 'react';

export const useAction = () => {
  const [pending, setPending] = useState(false);

  const run = async (action: () => Promise<unknown>, success?: string) => {
    setPending(true);
    try {
      await action();
      if (success) showToast('success', success);
      return true;
    } catch (error) {
      showToast('error', (error as Error).message);
      return false;
    } finally {
      setPending(false);
    }
  };

  return { pending, run };
};

export type Action = ReturnType<typeof useAction>;
