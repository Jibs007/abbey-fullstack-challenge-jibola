import { Router } from 'express';
import { db } from '../../db';
import { HttpError } from '../../middleware/errors';
import { mono } from '../mono/client';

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

accountRoutes.delete('/:id', async (req, res) => {
  const link = await db.bankLink.findFirst({ where: { id: req.params.id, userId: req.session.userId! } });
  if (!link) throw new HttpError(404, 'NOT_FOUND', 'Linked bank not found');
  if (link.source === 'MONO') {
    const sharedWith = await db.bankLink.count({
      where: { monoAccountId: link.monoAccountId, id: { not: link.id } },
    });
    if (sharedWith === 0) await mono.unlink(link.monoAccountId);
  }
  await db.bankLink.delete({ where: { id: link.id } });
  res.status(204).end();
});
