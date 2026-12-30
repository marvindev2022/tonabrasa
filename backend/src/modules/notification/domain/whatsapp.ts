const STORE = 'Tô na Brasa';

interface Recipient {
  userId: string;
  customerName: string;
  customerPhone: string;
  number: number;
  fulfillment: string;
  deliveryCode: string | null;
  cancelReason?: string | null;
}

interface Alert {
  audience: string;
}

const international = (phone: string): string | null => {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return /^55\d{10,11}$/.test(digits) ? digits : null;
};

const hourInBrazil = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23' });

const greeting = (now: Date): string => {
  const hour = Number(hourInBrazil.format(now));
  if (hour >= 5 && hour < 12) return 'Bom dia';
  return hour >= 12 && hour < 18 ? 'Boa tarde' : 'Boa noite';
};

const firstName = (name: string): string => {
  const [first = ''] = name.trim().split(/\s+/);
  return first && first[0].toUpperCase() + first.slice(1).toLowerCase();
};

const newsFor = ({ number, fulfillment, deliveryCode, cancelReason }: Recipient, status: string): string | null => {
  const order = `seu pedido *#${number}*`;
  const pickup = fulfillment === 'pickup';
  const code = deliveryCode ? `\n\nSeu código de entrega é *${deliveryCode}*. Informe só quando o pedido estiver em mãos, combinado?` : '';
  const reason = cancelReason ? `\nMotivo: ${cancelReason}` : '';
  const news: Record<string, string> = {
    paid: `Recebemos o pagamento do ${order}. Muito obrigado!`,
    preparing: `Boa notícia: ${order} já está na brasa 🔥\nAvisamos assim que ficar pronto.`,
    ready: pickup
      ? `${order[0].toUpperCase()}${order.slice(1)} está pronto! Pode vir buscar, estamos te esperando.`
      : `${order[0].toUpperCase()}${order.slice(1)} ficou pronto e logo sai para entrega.`,
    out_for_delivery: `${order[0].toUpperCase()}${order.slice(1)} está saindo para entrega 🛵${code}`,
    completed: `${order[0].toUpperCase()}${order.slice(1)} foi ${pickup ? 'retirado' : 'entregue'}. Bom apetite, e obrigado por pedir com a gente!`,
    cancelled: `Sentimos muito: ${order} foi cancelado.${reason}\nSe tiver qualquer dúvida, fale com a gente.`,
  };
  return news[status] ?? null;
};

export const whatsappFor = (order: Recipient, alerts: Alert[], status: string, now = new Date()) => {
  const notified = alerts.some(({ audience }) => audience === order.userId);
  const phone = international(order.customerPhone);
  const news = newsFor(order, status);
  if (!notified || !phone || !news) return null;
  const name = firstName(order.customerName);
  return { phone, text: `${greeting(now)}${name ? `, ${name}` : ''}! Aqui é do *${STORE}*.\n\n${news}` };
};
