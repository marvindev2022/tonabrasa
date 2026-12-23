export const HANDOVER_SECONDS = 240;

const permutations = (items: number[]): number[][] =>
  items.length <= 1
    ? [items]
    : items.flatMap((item, index) =>
        permutations([...items.slice(0, index), ...items.slice(index + 1)]).map((rest) => [item, ...rest]),
      );

export const stopOrder = (seconds: number[][], secondsLeft: number[]): number[] => {
  let best = { order: [] as number[], late: Infinity, travel: Infinity };
  for (const order of permutations(secondsLeft.map((_, index) => index))) {
    let at = 0;
    let travel = 0;
    let late = 0;
    for (const stop of order) {
      travel += seconds[at][stop + 1];
      late += Math.max(0, travel + HANDOVER_SECONDS * order.indexOf(stop) - secondsLeft[stop]);
      at = stop + 1;
    }
    travel += seconds[at][0];
    if (late < best.late || (late === best.late && travel < best.travel)) best = { order, late, travel };
  }
  return best.order;
};
