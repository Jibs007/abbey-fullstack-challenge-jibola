import { expect, test } from 'vitest';
import { bucketOf, periodContaining } from '../../dates';
import { partnerView, summarise, type Tx } from './aggregate';

const tx = (type: Tx['type'], amountKobo: number, category: string, date: string): Tx => ({
  type, amountKobo, category, date: new Date(date),
});
const november = { from: '2026-11-01', to: '2026-11-30' };
const txs = [
  tx('CREDIT', 100_000, 'income', '2026-11-25T09:00:00Z'),
  tx('DEBIT', 30_000, 'food', '2026-11-02T09:00:00Z'),
  tx('DEBIT', 20_000, 'food', '2026-11-03T09:00:00Z'),
  tx('DEBIT', 10_000, 'transport', '2026-11-03T10:00:00Z'),
];

test('adds up totals, buckets and categories', () => {
  const summary = summarise(txs, november, 'month');
  expect(summary.totals).toEqual({ receivedKobo: 100_000, spentKobo: 60_000, netKobo: 40_000, txCount: 4 });
  expect(summary.series).toEqual([{ bucket: '2026-11', receivedKobo: 100_000, spentKobo: 60_000 }]);
  expect(summary.byCategory.map((c) => [c.category, c.spentKobo, c.txCount])).toEqual([
    ['food', 50_000, 2],
    ['transport', 10_000, 1],
  ]);
  expect(summary.byCategory[0].share).toBeCloseTo(5 / 6);
});

test('keeps empty days and handles no data', () => {
  const summary = summarise([], november, 'day');
  expect(summary.series).toHaveLength(30);
  expect(summary.byCategory).toEqual([]);
});

test('uses the Lagos day, not the UTC day', () => {
  const lateNight = [tx('DEBIT', 500, 'food', '2026-11-30T23:30:00Z')]; // 00:30 on 1 Dec in Lagos
  const summary = summarise(lateNight, { from: '2026-11-30', to: '2026-12-01' }, 'day');
  expect(summary.series.map((s) => s.spentKobo)).toEqual([0, 500]);
});

test('ISO weeks and month ends', () => {
  expect(bucketOf('2027-01-01', 'week')).toBe('2026-W53');
  expect(bucketOf('2026-12-20', 'week')).toBe('2026-W51');
  expect(bucketOf('2025-12-29', 'week')).toBe('2026-W01');
  expect(periodContaining('2026-12-20', 'week')).toEqual({ from: '2026-12-14', to: '2026-12-20' }); // a Sunday
  expect(periodContaining('2027-01-01', 'week')).toEqual({ from: '2026-12-28', to: '2027-01-03' });
  expect(periodContaining('2028-02-10', 'month')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
});

test('percentage sharing contains no amounts', () => {
  const view = partnerView(summarise(txs, november, 'month'), 'PERCENTAGES');
  expect(JSON.stringify(view)).not.toContain('Kobo');
  expect(view).toEqual({
    share: 'PERCENTAGES',
    savedPercent: 40,
    totals: null,
    byCategory: [
      { category: 'food', percent: 83 },
      { category: 'transport', percent: 17 },
    ],
  });
});
