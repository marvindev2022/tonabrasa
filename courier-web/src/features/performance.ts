import { FinishedRun } from './delivery-api';
import { dayOf } from './earnings';

const average = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null);

export const performanceOf = (runs: FinishedRun[], promisedMinutes: number) => {
  const deliveries = runs.flatMap((run) => run.deliveries);
  const ratings = deliveries.flatMap(({ rating }) => (rating === null ? [] : [rating]));
  const late = deliveries.filter(({ minutes }) => minutes > promisedMinutes);
  return {
    rating: average(ratings),
    ratings: ratings.length,
    stars: [5, 4, 3, 2, 1].map((star) => ({ star, count: ratings.filter((rating) => rating === star).length })),
    onTimePercent: deliveries.length ? Math.round(((deliveries.length - late.length) / deliveries.length) * 100) : null,
    late: late.length,
    delayMinutes: Math.round(average(late.map(({ minutes }) => minutes - promisedMinutes)) ?? 0),
    deliveryMinutes: Math.round(average(deliveries.map(({ minutes }) => minutes)) ?? 0),
  };
};

export const timeByDay = (runs: FinishedRun[]) => {
  const days = [...new Set([...runs].reverse().map(dayOf))];
  return days.map((day) => {
    const timed = runs.filter((run) => dayOf(run) === day && run.estimatedMinutes !== null);
    return {
      day,
      estimated: Math.round(average(timed.map((run) => run.estimatedMinutes!)) ?? 0),
      real: Math.round(average(timed.map((run) => run.minutes)) ?? 0),
    };
  });
};
