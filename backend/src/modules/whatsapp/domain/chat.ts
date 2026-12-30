import { z } from 'zod';

export const incomingSchema = z.object({
  jid: z.string().max(80),
  altJid: z.string().max(80).nullish(),
  fromMe: z.boolean(),
  text: z.string().max(1000),
});

export type Incoming = z.infer<typeof incomingSchema>;

export const phoneOf = ({ jid, altJid, fromMe }: Incoming): string | null => {
  if (fromMe) return null;
  const direct = [jid, altJid].find((value) => value?.endsWith('@s.whatsapp.net'));
  return direct?.match(/^55(\d{10,11})@/)?.[1] ?? null;
};

export const userIdOf = (hash: string): string =>
  `${hash.slice(0, 8)}-${hash.slice(8, 12)}-8${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;

export const money = (cents: number): string => `R$ ${(cents / 100).toFixed(2).replace('.', ',')}`;

export const numbered = (lines: string[]): string => lines.map((line, index) => `*${index + 1}* - ${line}`).join('\n');

export const pick = <T>(options: T[], text: string): T | undefined =>
  /^\d{1,3}$/.test(text) ? options[Number(text) - 1] : undefined;

export const pickMany = <T>(options: T[], text: string, limit: number): T[] | null => {
  if (text === '0') return [];
  const picked = text.split(/[^\d]+/).filter(Boolean).map((value) => pick(options, value));
  return picked.length && picked.length <= limit && picked.every((option) => option !== undefined) ? (picked as T[]) : null;
};

const PROBLEMS: [string, string][] = [
  ['Store closed', 'A loja está fechada agora. Seu carrinho fica guardado.'],
  ['Unavailable:', 'Um item do carrinho acabou. Envie *carrinho* para revisar.'],
  ['Product unavailable', 'Essa quantidade não está disponível.'],
  ['Delivery unavailable', 'Ainda não entregamos nesse bairro. Envie *carrinho* e escolha retirada.'],
  ['Too many pending orders', 'Você já tem pedidos em aberto. Aguarde um deles ser concluído.'],
  ['Too many recent orders', 'Muitos pedidos em pouco tempo. Tente mais tarde.'],
  ['Too many units', 'Quantidade acima do limite por pedido em aberto.'],
  ['Price changed', 'Um preço mudou. Envie *carrinho* para conferir o novo total.'],
];

export const problemText = (message: string): string | null =>
  PROBLEMS.find(([prefix]) => message.startsWith(prefix))?.[1] ?? null;

export const STATUS_TEXT: Record<string, string> = {
  pending_payment: 'aguardando pagamento',
  received: 'recebido',
  paid: 'pago',
  preparing: 'em preparo',
  ready: 'pronto',
  out_for_delivery: 'saiu para entrega',
  completed: 'concluído',
  cancelled: 'cancelado',
};
