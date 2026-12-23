import { statusLabels } from '../../../store-web/src/features/order-status';
import { StoreOrder } from './orders-api';

export const whatsappLink = ({ customerPhone, customerName, number, status }: StoreOrder): string => {
  const text = `Olá, ${customerName}! Seu pedido ${number} está: ${statusLabels[status] ?? status}.`;
  return `https://wa.me/55${customerPhone}?text=${encodeURIComponent(text)}`;
};
