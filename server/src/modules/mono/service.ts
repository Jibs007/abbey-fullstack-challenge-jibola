import { db } from '../../db';
import { HttpError } from '../../middleware/errors';
import { classify } from '../transactions/categorise';
import { mono } from './client';

const accountType = (type?: string | null) => {
  const word = type?.split('_')[0].toLowerCase();
  return word ? word[0].toUpperCase() + word.slice(1) : null;
};

export async function syncAccount(userId: string, monoAccountId: string) {
  const { account, meta } = await mono.account(monoAccountId);
  if (account.currency && account.currency !== 'NGN') {
    await mono.unlink(monoAccountId);
    throw new HttpError(422, 'NAIRA_ONLY', 'Mirror only supports naira accounts for now. Please pick a naira account.');
  }
  const waitingForTransactions =
    meta.data_status === 'AVAILABLE' && !!meta.retrieved_data && !meta.retrieved_data.includes('transactions');
  const dataStatus = waitingForTransactions ? 'PROCESSING' : meta.data_status;
  const ready = dataStatus !== 'PROCESSING';
  const transactions = ready ? await mono.transactions(monoAccountId) : [];

  const details = {
    institutionName: account.institution?.name ?? 'Bank',
    accountName: account.name,
    accountNumberLast4: account.account_number?.slice(-4),
    accountType: accountType(account.type),
    balanceKobo: account.balance == null ? undefined : BigInt(Math.round(account.balance)),
    currency: account.currency ?? 'NGN',
    dataStatus,
    ...(ready && { lastSyncedAt: new Date() }),
  };
  const link = await db.bankLink.upsert({
    where: { userId_monoAccountId: { userId, monoAccountId } },
    update: details,
    create: { ...details, userId, monoAccountId },
  });

  const rules = new Map(
    (await db.categoryRule.findMany({ where: { userId } })).map((rule) => [rule.pattern, rule.category]),
  );
  const { count } = await db.transaction.createMany({
    skipDuplicates: true,
    data: transactions.map((tx) => {
      const type = tx.type === 'credit' ? ('CREDIT' as const) : ('DEBIT' as const);
      return {
        userId,
        bankLinkId: link.id,
        source: 'MONO' as const,
        externalId: tx.id,
        type,
        amountKobo: BigInt(tx.amount),
        narration: tx.narration,
        rawCategory: tx.category,
        date: tx.date,
        ...classify(rules, tx.narration, type, tx.category),
      };
    }),
  });
  return { id: link.id, dataStatus, imported: count };
}
