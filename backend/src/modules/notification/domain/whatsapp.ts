interface Recipient {
  userId: string;
  customerPhone: string;
}

interface Alert {
  audience: string;
  title: string;
  body: string;
}

const international = (phone: string): string | null => {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return /^55\d{10,11}$/.test(digits) ? digits : null;
};

export const whatsappFor = (order: Recipient, alerts: Alert[]) => {
  const alert = alerts.find(({ audience }) => audience === order.userId);
  const phone = international(order.customerPhone);
  return alert && phone ? { phone, text: `${alert.title}: ${alert.body}` } : null;
};
