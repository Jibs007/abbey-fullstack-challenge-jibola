import { Router } from 'express';
import { db } from '../../db';

export const accountRoutes = Router();

accountRoutes.get('/', async (req, res) => {
  const links = await db.bankLink.findMany({
    where: { userId: req.session.userId! },
    orderBy: [{ createdAt: 'asc' }, { monoAccountId: 'asc' }],
  });
  const accounts = links.map((link) => ({
    id: link.id,
    institutionName: link.institutionName,
    accountName: link.accountName,
    last4: link.accountNumberLast4,
    type: link.accountType,
    balanceKobo: link.balanceKobo === null ? null : Number(link.balanceKobo),
    lastSyncedAt: link.lastSyncedAt,
    source: link.source,
  }));
  res.json({ accounts, totalBalanceKobo: accounts.reduce((sum, a) => sum + (a.balanceKobo ?? 0), 0) });
});
