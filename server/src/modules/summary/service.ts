import { within, type DateRange, type GroupBy } from '../../dates';
import { db } from '../../db';
import { summarise } from './aggregate';

export async function summaryFor(userId: string, range: DateRange, groupBy: GroupBy) {
  const rows = await db.transaction.findMany({
    where: { userId, date: within(range) },
    select: { type: true, amountKobo: true, category: true, date: true },
  });
  const txs = rows.map((row) => ({ ...row, amountKobo: Number(row.amountKobo) }));
  return summarise(txs, range, groupBy);
}
