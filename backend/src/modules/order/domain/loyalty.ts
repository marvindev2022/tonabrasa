export const LOYALTY_GOAL = 10;
const REWARD_RATE = 0.5;

export interface Loyalty {
  progress: number;
  goal: number;
  rewardCents: number;
}

export const loyaltyOf = (subtotals: number[], redeemed: number): Loyalty => {
  const start = redeemed * LOYALTY_GOAL;
  const block = subtotals.slice(start, start + LOYALTY_GOAL);
  const complete = block.length === LOYALTY_GOAL;
  const average = block.reduce((sum, subtotal) => sum + subtotal, 0) / LOYALTY_GOAL;
  return {
    progress: block.length,
    goal: LOYALTY_GOAL,
    rewardCents: complete ? Math.round(average * REWARD_RATE) : 0,
  };
};
