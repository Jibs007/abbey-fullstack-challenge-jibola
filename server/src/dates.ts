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

/** The whole calendar month or year that contains the day. */
export function periodContaining(day: string, period: 'month' | 'year'): DateRange {
  const year = Number(day.slice(0, 4));
  if (period === 'year') return { from: `${day.slice(0, 4)}-01-01`, to: `${day.slice(0, 4)}-12-31` };
  const lastDay = new Date(Date.UTC(year, Number(day.slice(5, 7)), 0)).getUTCDate();
  return { from: `${day.slice(0, 7)}-01`, to: `${day.slice(0, 7)}-${lastDay}` };
}

const MAX_RANGE_DAYS = 3660;
export const rangeQuery = z
  .object({ from: z.iso.date(), to: z.iso.date() })
  .refine((r) => r.from <= r.to, 'from must not be after to')
  .refine((r) => Date.parse(r.to) - Date.parse(r.from) <= MAX_RANGE_DAYS * DAY_MS, 'Range is too long');
