import { useEffect, useRef } from 'react';
import { StoreInfo } from './store-info';
import { showToast } from './toast';

export const useStoreStatusToast = (info: StoreInfo | null) => {
  const wasOpen = useRef<boolean | null>(null);

  useEffect(() => {
    if (!info) return;
    if (wasOpen.current !== null && wasOpen.current !== info.open) {
      if (info.open) showToast('success', 'Pode fazer seu pedido.', 'A loja abriu');
      else showToast('error', 'Seu carrinho fica salvo.', 'A loja fechou');
    }
    wasOpen.current = info.open;
  }, [info]);
};
