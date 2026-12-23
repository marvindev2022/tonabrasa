import { CustomerProfile, OrderSlot } from './customer-api';
import { daysSince, LAPSED_DAYS } from './promotions';
import { WEEKDAYS } from './report-series';

const LOYAL_ORDERS = 4;
const REGULARS = 20;

export interface Opportunity {
  id: string;
  title: string;
  reason: string;
  offer: string;
  audience: CustomerProfile[];
}

const weakestDay = (slots: OrderSlot[]) => {
  const totals = WEEKDAYS.map((label, weekday) => ({
    label,
    orders: slots.filter((slot) => slot.weekday === weekday).reduce((sum, slot) => sum + slot.orders, 0),
  }));
  const average = totals.reduce((sum, day) => sum + day.orders, 0) / totals.length;
  return { ...[...totals].sort((a, b) => a.orders - b.orders)[0], average: Math.round(average) };
};

export const findOpportunities = (slots: OrderSlot[], customers: CustomerProfile[], now = new Date()): Opportunity[] => {
  const weakest = weakestDay(slots);
  return [
    {
      id: 'weak-day',
      title: `Movimentar ${weakest.label}`,
      reason: `${weakest.label} teve ${weakest.orders} pedidos; a média por dia da semana é ${weakest.average}.`,
      offer: `${weakest.label} é dia de oferta: peça hoje e ganhe um agrado.`,
      audience: [...customers].sort((a, b) => b.orders - a.orders).slice(0, REGULARS),
    },
    {
      id: 'second-order',
      title: 'Trazer para a segunda compra',
      reason: 'Compraram uma única vez no período.',
      offer: 'Que tal o segundo pedido? Temos um desconto esperando por você.',
      audience: customers.filter((customer) => customer.orders === 1),
    },
    {
      id: 'loyal-lapsed',
      title: 'Recuperar clientes fiéis',
      reason: `Compraram ${LOYAL_ORDERS} vezes ou mais e estão há mais de ${LAPSED_DAYS} dias sem pedir.`,
      offer: 'Sentimos sua falta! Volte e ganhe um agrado no próximo pedido.',
      audience: customers.filter(
        (customer) => customer.orders >= LOYAL_ORDERS && daysSince(customer.lastOrderAt, now) > LAPSED_DAYS,
      ),
    },
  ].filter((opportunity) => slots.length > 0 && opportunity.audience.length > 0);
};
