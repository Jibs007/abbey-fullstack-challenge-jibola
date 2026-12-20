import type { TxType } from '@prisma/client';
import { bucketOf, bucketsIn, lagosDay, type DateRange, type GroupBy } from '../../dates';

export type Tx = { type: TxType; amountKobo: number; category: string; date: Date };

export function summarise(txs: Tx[], range: DateRange, groupBy: GroupBy) {
  const totals = { receivedKobo: 0, spentKobo: 0, netKobo: 0, txCount: txs.length };
  const series = new Map(
    bucketsIn(range, groupBy).map((bucket) => [bucket, { bucket, receivedKobo: 0, spentKobo: 0 }]),
  );
  const categories = new Map<string, { category: string; spentKobo: number; txCount: number }>();

  for (const tx of txs) {
    const side = tx.type === 'CREDIT' ? 'receivedKobo' : 'spentKobo';
    totals[side] += tx.amountKobo;
    series.get(bucketOf(lagosDay(tx.date), groupBy))![side] += tx.amountKobo;
    if (tx.type === 'DEBIT') {
      const entry = categories.get(tx.category) ?? { category: tx.category, spentKobo: 0, txCount: 0 };
      entry.spentKobo += tx.amountKobo;
      entry.txCount += 1;
      categories.set(tx.category, entry);
    }
  }
  totals.netKobo = totals.receivedKobo - totals.spentKobo;

  const byCategory = [...categories.values()]
    .sort((a, b) => b.spentKobo - a.spentKobo)
    .map((c) => ({ ...c, share: totals.spentKobo ? c.spentKobo / totals.spentKobo : 0 }));

  return { range, totals, series: [...series.values()], byCategory };
}

export type Summary = ReturnType<typeof summarise>;

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/**
 * What a partner may see. Fields are picked one by one so nothing new leaks by default, and
 * percentages are whole numbers because exact ratios could be worked back into amounts.
 */
export function partnerView({ totals, byCategory }: Summary, share: 'PERCENTAGES' | 'TOTALS') {
  const showAmounts = share === 'TOTALS';
  return {
    share,
    savedPercent: totals.receivedKobo ? percent(totals.netKobo, totals.receivedKobo) : null,
    totals: showAmounts
      ? { receivedKobo: totals.receivedKobo, spentKobo: totals.spentKobo, netKobo: totals.netKobo }
      : null,
    byCategory: byCategory.map((c) => ({
      category: c.category,
      percent: percent(c.spentKobo, totals.spentKobo),
      ...(showAmounts && { spentKobo: c.spentKobo }),
    })),
  };
}
