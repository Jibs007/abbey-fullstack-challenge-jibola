import { db } from '../../db';
import { classify } from '../transactions/categorise';
import { generatePractice } from './generate';

/** Replaces the user's practice banks and their transactions. Real linked banks are left alone. */
export async function resetPractice(user: { id: string; email: string }, months: number) {
  const userId = user.id;
  const source = 'PRACTICE' as const;
  const rules = new Map(
    (await db.categoryRule.findMany({ where: { userId } })).map((rule) => [rule.pattern, rule.category]),
  );
  const { banks, txs } = generatePractice(user.email, months);
  const links = banks.map((bank, i) => ({
    ...bank, id: crypto.randomUUID(), userId, source, monoAccountId: `practice-${i}`, lastSyncedAt: new Date(),
  }));
  const data = txs.map(({ bank, ...tx }) => ({
    ...tx, ...classify(rules, tx.narration, tx.type), userId, source, bankLinkId: links[bank].id,
  }));
  await db.$transaction([
    db.transaction.deleteMany({ where: { userId, source } }),
    db.bankLink.deleteMany({ where: { userId, source } }),
    db.bankLink.createMany({ data: links }),
    db.transaction.createMany({ data }),
    db.user.updateMany({ where: { id: userId, onboardingStep: 'LINK_BANK' }, data: { onboardingStep: 'DONE' } }),
  ]);
  return data.length;
}
