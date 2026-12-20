import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { CATEGORY_IDS } from './categories';
import { lagosToday, monthName, shortDate } from './dates';
import type { Period } from './data';

export const PERIODS: { id: Period; label: string; title: string }[] = [
  { id: 'today', label: 'Today', title: 'Today' },
  { id: 'week', label: 'Week', title: 'This week' },
  { id: 'month', label: 'Month', title: 'This month' },
  { id: 'year', label: 'Year', title: 'This year' },
];

const isDay = (value: string | null): value is string => /^\d{4}-\d{2}-\d{2}$/.test(value ?? '');

function change(before: URLSearchParams, changes: Record<string, string | null>) {
  const next = new URLSearchParams(before);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) next.delete(key);
    else next.set(key, value);
  }
  return next;
}

export function useFilters() {
  const [params, setParams] = useSearchParams();
  const from = params.get('from');
  const to = params.get('to');
  const custom = isDay(from) && isDay(to) ? { from, to } : null;
  const period = custom ? null : (PERIODS.find((p) => p.id === params.get('period'))?.id ?? 'month');

  const set = (changes: Record<string, string | null>) =>
    setParams((before) => change(before, changes), { replace: true });

  const title = custom
    ? `${shortDate(custom.from)} – ${shortDate(custom.to)}`
    : period === 'month'
      ? monthName(lagosToday().slice(0, 7), 'long')
      : PERIODS.find((p) => p.id === period)!.title;

  return {
    account: params.get('account') ?? 'all',
    period,
    custom,
    title,
    range: (custom ?? { period: period! }) as Record<string, string>,
    search: params.size ? `?${params}` : '',
    q: params.get('q') ?? '',
    type: ['CREDIT', 'DEBIT'].find((type) => type === params.get('type')) ?? '',
    category: CATEGORY_IDS.find((id) => id === params.get('category')) ?? '',
    setQ: useCallback((q: string) => setParams((before) => change(before, { q: q || null }), { replace: true }), [setParams]),
    setType: (type: string) => set({ type: type === 'all' ? null : type }),
    setCategory: (category: string) => set({ category: category === 'all' ? null : category }),
    clear: () => set({ q: null, type: null, category: null }),
    setAccount: (account: string) => set({ account: account === 'all' ? null : account }),
    setPeriod: (next: Period) => set({ period: next, from: null, to: null }),
    setCustom: (range: { from: string; to: string }) => set({ ...range, period: null }),
  };
}

export type Filters = ReturnType<typeof useFilters>;
