import { useEffect, useState } from 'react';
import { formatMoney } from '../../../store-web/src/features/money';
import { fetchReferrals, Referral } from '../features/delivery-api';

export const Referrals = () => {
  const [referrals, setReferrals] = useState<Referral[]>([]);

  useEffect(() => {
    fetchReferrals().then(setReferrals, () => undefined);
  }, []);

  return (
    <div className="panel">
      <strong>Indique um amigo e ganhe R$ 10</strong>
      <span className="muted">O bônus sai quando ele completar 10 entregas. Peça à loja para cadastrá-lo com a sua indicação.</span>
      {referrals.map((referral) => (
        <p className="line-row" key={referral.friendName}>
          <span>
            {referral.friendName} · {referral.deliveries} de {referral.goal} entregas
          </span>
          <strong>{referral.earnedAt ? `+ ${formatMoney(referral.bonusCents)}` : 'em andamento'}</strong>
        </p>
      ))}
    </div>
  );
};
