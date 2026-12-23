import { useEffect, useState } from 'react';
import { Address } from './account-api';
import { DeliveryQuote, fetchDeliveryQuote } from './orders-api';

export const useDeliveryQuote = (address: Address | null) => {
  const [result, setResult] = useState<{ address: Address; quote: DeliveryQuote } | null>(null);

  useEffect(() => {
    if (!address) return;
    fetchDeliveryQuote(address.id).then(
      (quote) => setResult({ address, quote }),
      () => undefined,
    );
  }, [address]);

  return result && result.address === address ? result.quote : null;
};
