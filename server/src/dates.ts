import { z } from 'zod';

// Nigeria is UTC+1 all year, so a fixed offset is exact.
const LAGOS_OFFSET_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

export type GroupBy = 'day' | 'week' | 'month' | 'year';
export type DateRange = { from: string; to: string }; // YYYY-MM-DD, both days included

export const lagosDay = (date: Date) =>
  new Date(date.getTime() + LAGOS_OFFSET_MS).toISOString().slice(0, 10);

export const startOfLagosDay = (day: string) => new Date(`${day}T00:00:00+01:00`);

/** Prisma filter covering every moment of the range. */
export const within = ({ from, to }: DateRange) => ({
  gte: startOfLagosDay(from),
  lt: new Date(startOfLagosDay(to).getTime() + DAY_MS),
});

export function bucketOf(day: string, groupBy: GroupBy): string {
  if (groupBy === 'day') return day;
  if (groupBy === 'month') return day.slice(0, 7);
  if (groupBy === 'year') return day.slice(0, 4);
  // An ISO week belongs to the year that contains its Thursday.
  const thursday = new Date(`${day}T00:00:00Z`);
  thursday.setUTCDate(thursday.getUTCDate() + 4 - (thursday.getUTCDay() || 7));
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  const week = Math.floor((thursday.getTime() - yearStart) / DAY_MS / 7) + 1;
  return `${thursday.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** Every bucket in the range, including the ones with no transactions. */
export function bucketsIn({ from, to }: DateRange, groupBy: GroupBy): string[] {
  const buckets = new Set<string>();
  for (let t = Date.parse(from); t <= Date.parse(to); t += DAY_MS) {
    buckets.add(bucketOf(new Date(t).toISOString().slice(0, 10), groupBy));
  }
  return [...buckets];
}

export const PERIODS = ['today', 'week', 'month', 'year'] as const;
export type Period = (typeof PERIODS)[number];

/** The whole day, Monday-to-Sunday week, calendar month or year that contains the day. */
export function periodContaining(day: string, period: Period): DateRange {
  const year = day.slice(0, 4);
  if (period === 'today') return { from: day, to: day };
  if (period === 'year') return { from: `${year}-01-01`, to: `${year}-12-31` };
  if (period === 'week') {
    const start = new Date(`${day}T00:00:00Z`);
    const monday = start.getTime() - ((start.getUTCDay() + 6) % 7) * DAY_MS;
    const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
    return { from: iso(monday), to: iso(monday + 6 * DAY_MS) };
  }
  const lastDay = new Date(Date.UTC(Number(year), Number(day.slice(5, 7)), 0)).getUTCDate();
  return { from: `${day.slice(0, 7)}-01`, to: `${day.slice(0, 7)}-${lastDay}` };
}

const MAX_RANGE_DAYS = 3660;
/** Accepts either period=month or from=…&to=…, and always gives back { from, to }. */
export const rangeQuery = z
  .object({ period: z.enum(PERIODS).optional(), from: z.iso.date().optional(), to: z.iso.date().optional() })
  .transform(({ period, from, to }, ctx): DateRange => {
    if (period) return periodContaining(lagosDay(new Date()), period);
    const fail = (message: string) => {
      ctx.addIssue({ code: 'custom', message });
      return z.NEVER;
    };
    if (!from || !to) return fail('Send either period, or both from and to');
    if (from > to) return fail('from must not be after to');
    if (Date.parse(to) - Date.parse(from) > MAX_RANGE_DAYS * DAY_MS) return fail('Range is too long');
    return { from, to };
  });

/** One bank link id, or "all". */
export const accountQuery = z.object({ account: z.string().min(1).default('all') });
