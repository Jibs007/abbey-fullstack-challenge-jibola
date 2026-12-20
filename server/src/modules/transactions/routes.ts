import { Router } from 'express';
import { z } from 'zod';
import { accountQuery, rangeQuery, within } from '../../dates';
import { db } from '../../db';
import { HttpError } from '../../middleware/errors';
import { CATEGORIES, ruleKey } from './categorise';

const listQuery = rangeQuery.and(accountQuery).and(
  z.object({
    type: z.enum(['CREDIT', 'DEBIT']).optional(),
    category: z.enum(CATEGORIES).optional(),
    q: z.string().trim().max(100).optional(),
    cursor: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  }),
);
const correctionBody = z.object({
  category: z.enum(CATEGORIES),
  applyToSimilar: z.boolean().default(false),
});

export const transactionRoutes = Router();

transactionRoutes.get('/', async (req, res) => {
  const { from, to, account, type, category, q, cursor, limit } = listQuery.parse(req.query);
  const where = {
    userId: req.session.userId!,
    date: within({ from, to }),
    bankLinkId: account === 'all' ? undefined : account,
    type,
    category,
    narration: q ? { contains: q, mode: 'insensitive' as const } : undefined,
  };
  const [total, rows] = await Promise.all([
    db.transaction.count({ where }),
    db.transaction.findMany({
      where,
      orderBy: [{ date: 'desc' }, { id: 'desc' }],
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      take: limit + 1, // the extra row only tells us whether there is another page
      select: {
        id: true, source: true, type: true, amountKobo: true, narration: true, category: true, date: true,
        bankLink: { select: { id: true, institutionName: true } },
      },
    }),
  ]);
  const items = rows.slice(0, limit).map((row) => ({
    ...row,
    amountKobo: Number(row.amountKobo),
    canApplyToSimilar: ruleKey(row.narration) !== '',
  }));
  res.json({ items, total, nextCursor: rows.length > limit ? items.at(-1)!.id : null });
});

transactionRoutes.patch('/:id', async (req, res) => {
  const userId = req.session.userId!;
  const { category, applyToSimilar } = correctionBody.parse(req.body);
  const tx = await db.transaction.findFirst({ where: { id: req.params.id, userId } });
  if (!tx) throw new HttpError(404, 'NOT_FOUND', 'Transaction not found');

  const correction = { category, categorySource: 'USER' as const };
  const pattern = ruleKey(tx.narration);
  if (!applyToSimilar || !pattern) {
    await db.transaction.update({ where: { id: tx.id }, data: correction });
    res.json({ updated: 1 });
    return;
  }
  // shortcut: compares every narration in memory, store the key in a column past ~50k rows per user
  const others = await db.transaction.findMany({
    where: { userId, categorySource: { not: 'USER' } },
    select: { id: true, narration: true },
  });
  const ids = others.filter((other) => ruleKey(other.narration) === pattern).map((other) => other.id);
  const [, { count }] = await db.$transaction([
    db.categoryRule.upsert({
      where: { userId_pattern: { userId, pattern } },
      update: { category },
      create: { userId, pattern, category },
    }),
    db.transaction.updateMany({ where: { userId, id: { in: [...ids, tx.id] } }, data: correction }),
  ]);
  res.json({ updated: count });
});

transactionRoutes.delete('/', async (req, res) => {
  const { count } = await db.transaction.deleteMany({ where: { userId: req.session.userId! } });
  res.json({ deleted: count });
});
