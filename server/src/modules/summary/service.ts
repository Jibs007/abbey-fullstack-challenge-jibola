import { lagosDay, periodContaining, PERIODS, within, type DateRange, type GroupBy } from '../../dates';
import { db } from '../../db';
import { summarise } from './aggregate';

const scope = (userId: string, range: DateRange, account: string) => ({
  userId,
  date: within(range),
  bankLinkId: account === 'all' ? undefined : account,
});

export async function summaryFor(userId: string, range: DateRange, groupBy: GroupBy, account = 'all') {
  const rows = await db.transaction.findMany({
    where: scope(userId, range, account),
    select: { type: true, amountKobo: true, category: true, date: true },
  });
  const txs = rows.map((row) => ({ ...row, amountKobo: Number(row.amountKobo) }));
  return summarise(txs, range, groupBy);
}

/** Spent and received today, this week, this month and this year. */
export async function spendCards(userId: string, account: string) {
  const today = lagosDay(new Date());
  const cards = await Promise.all(
    PERIODS.map(async (period) => {
      const sides = await db.transaction.groupBy({
        by: ['type'],
        where: scope(userId, periodContaining(today, period), account),
        _sum: { amountKobo: true },
        _count: true,
      });
      const sum = (type: string) => Number(sides.find((s) => s.type === type)?._sum.amountKobo ?? 0);
      const txCount = sides.reduce((n, s) => n + s._count, 0);
      return [period, { spentKobo: sum('DEBIT'), receivedKobo: sum('CREDIT'), txCount }] as const;
    }),
  );
  return Object.fromEntries(cards);
}
