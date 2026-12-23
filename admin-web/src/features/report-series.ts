import { Total } from './management-api';

export const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const dayLabel = (key: string): string => key.split('-').reverse().slice(0, 2).join('/');

export const comparison = (current: Total[], doubled: Total[]) =>
  current.map((day, index) => ({
    label: dayLabel(day.key),
    current: day.revenueCents,
    previous: doubled[index]?.revenueCents ?? 0,
  }));

export const byWeekday = (days: Total[]) =>
  WEEKDAYS.map((label, weekday) => ({
    label,
    revenueCents: days
      .filter((day) => new Date(`${day.key}T12:00:00Z`).getUTCDay() === weekday)
      .reduce((sum, day) => sum + day.revenueCents, 0),
  }));

export const byHourOfDay = (hours: Total[]) =>
  hours.map(({ key, quantity }) => ({ label: `${key}h`, quantity }));

export const change = (current: number, previous: number): number | null =>
  previous ? Math.round(((current - previous) / previous) * 100) : null;
