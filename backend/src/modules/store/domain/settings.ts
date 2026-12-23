import { z } from 'zod';

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const text = (max: number) => z.string().trim().max(max).default('');

export const settingsSchema = z.object({
  hours: z.array(z.object({ open: time, close: time }).nullable()).length(7).nullable().default(null),
  paused: z.boolean().default(false),
  phone: text(20),
  address: text(160),
  legalName: text(120),
  document: text(20),
  pixKey: text(77),
  pixName: text(25),
  pixCity: text(15),
  location: z
    .string()
    .trim()
    .regex(/^(-?\d{1,2}(\.\d+)?\s*,\s*-?\d{1,3}(\.\d+)?)?$/)
    .default(''),
  deliveryBaseCents: z.number().int().min(0).max(100_000).default(0),
  deliveryPerKmCents: z.number().int().min(0).max(100_000).default(0),
  courierPercent: z.number().int().min(0).max(100).default(60),
  fuelPriceCents: z.number().int().min(0).max(10_000).default(620),
  kmPerLiter: z.number().int().min(1).max(200).default(40),
  deliveryMinutes: z.number().int().min(10).max(240).default(45),
});

export type Settings = z.infer<typeof settingsSchema>;

export const zoneSchema = z.object({
  neighborhood: z.string().trim().min(2).max(60),
  feeCents: z.number().int().min(0).max(100_000),
});

const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Sao_Paulo',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const isOpen = ({ hours, paused }: Pick<Settings, 'hours' | 'paused'>, now = new Date()): boolean => {
  if (paused) return false;
  if (!hours) return true;
  const parts = Object.fromEntries(clock.formatToParts(now).map((part) => [part.type, part.value]));
  const weekday = WEEK.indexOf(parts.weekday);
  const current = `${parts.hour}:${parts.minute}`;
  const today = hours[weekday];
  const yesterday = hours[(weekday + 6) % 7];
  const openedToday =
    today !== null && current >= today.open && (today.close <= today.open || current < today.close);
  const openSinceYesterday =
    yesterday !== null && yesterday.close <= yesterday.open && current < yesterday.close;
  return openedToday || openSinceYesterday;
};
