const LAGOS = 'Africa/Lagos';

export const lagosToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: LAGOS }).format(new Date());

const asDate = (day: string) => new Date(`${day}T12:00:00Z`);

export const monthName = (month: string, style: 'short' | 'long') =>
  asDate(`${month}-01`).toLocaleDateString('en-GB', { month: style });

export const shortDate = (day: string) =>
  asDate(day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export function lastSixMonths() {
  const [year, month] = lagosToday().split('-').map(Number);
  const iso = (date: Date) => date.toISOString().slice(0, 10);
  return { from: iso(new Date(Date.UTC(year, month - 6, 1))), to: iso(new Date(Date.UTC(year, month, 0))) };
}

export function timeAgo(date: string) {
  const minutes = Math.floor((Date.now() - Date.parse(date)) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} hr ago`;
  const days = Math.floor(minutes / (24 * 60));
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}

export const lagosDay = (date: string) => new Intl.DateTimeFormat('en-CA', { timeZone: LAGOS }).format(new Date(date));

export const lagosTime = (date: string) =>
  new Date(date).toLocaleTimeString('en-GB', { timeZone: LAGOS, hour: '2-digit', minute: '2-digit' });

export function dayHeading(day: string) {
  const daysAgo = Math.round((Date.parse(lagosToday()) - Date.parse(day)) / (24 * 60 * 60_000));
  const sameYear = day.slice(0, 4) === lagosToday().slice(0, 4);
  const date = asDate(day).toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', ...(!sameYear && { year: 'numeric' }),
  });
  if (daysAgo === 0) return `Today · ${date}`;
  return daysAgo === 1 ? `Yesterday · ${date}` : date;
}
