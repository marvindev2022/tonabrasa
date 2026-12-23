export const REFERRAL_GOAL = 10;
export const REFERRAL_BONUS_CENTS = 1000;

export const referralProgress = (deliveredAt: Date[]) => {
  const earnedAt = [...deliveredAt].sort((a, b) => a.getTime() - b.getTime())[REFERRAL_GOAL - 1] ?? null;
  return {
    deliveries: Math.min(deliveredAt.length, REFERRAL_GOAL),
    goal: REFERRAL_GOAL,
    bonusCents: REFERRAL_BONUS_CENTS,
    earnedAt,
  };
};
