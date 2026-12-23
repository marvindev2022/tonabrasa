import { brand } from '../../../store-web/src/brand';
import { CustomerProfile } from '../features/customer-api';

interface AudienceProps {
  summary: string;
  customers: CustomerProfile[];
  offer: string;
}

const inviteLink = ({ name, phone }: CustomerProfile, offer: string): string => {
  const text = `Olá, ${name}! Aqui é da ${brand.firstName} ${brand.lastName}. ${offer}`;
  return `https://wa.me/55${phone}?text=${encodeURIComponent(text)}`;
};

export const Audience = ({ summary, customers, offer }: AudienceProps) => (
  <details>
    <summary>{summary}</summary>
    {customers.map((customer) => (
      <a key={customer.userId} className="link" href={inviteLink(customer, offer)} target="_blank" rel="noreferrer">
        Chamar {customer.name}
      </a>
    ))}
  </details>
);
