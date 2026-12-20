import { db } from '../../db';
import { generatePractice } from './generate';

/** Replaces the user's practice data. Transactions from a linked bank are left alone. */
export async function resetPractice(user: { id: string; email: string }, months: number) {
  const data = generatePractice(user.email, months).map((tx) => ({
    ...tx,
    userId: user.id,
    source: 'PRACTICE' as const,
  }));
  await db.$transaction([
    db.transaction.deleteMany({ where: { userId: user.id, source: 'PRACTICE' } }),
    db.transaction.createMany({ data }),
  ]);
  return data.length;
}
