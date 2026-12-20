import { Router } from 'express';
import { z } from 'zod';
import { rangeQuery, within } from '../../dates';
import { db } from '../../db';
import { CATEGORIES } from './categorise';

const listQuery = rangeQuery.and(
  z.object({
    type: z.enum(['CREDIT', 'DEBIT']).optional(),
    category: z.enum(CATEGORIES).optional(),
    page: z.coerce.number().int().min(1).max(100_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(25),
  }),
);

export const transactionRoutes = Router();

transactionRoutes.get('/', async (req, res) => {
  const { from, to, type, category, page, pageSize } = listQuery.parse(req.query);
  const where = { userId: req.session.userId!, date: within({ from, to }), type, category };
  const [total, rows] = await Promise.all([
    db.transaction.count({ where }),
    db.transaction.findMany({
      where,
      orderBy: [{ date: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: { id: true, source: true, type: true, amountKobo: true, narration: true, category: true, date: true },
    }),
  ]);
  const items = rows.map((row) => ({ ...row, amountKobo: Number(row.amountKobo) }));
  res.json({ items, total, page, pageSize });
});

transactionRoutes.delete('/', async (req, res) => {
  const { count } = await db.transaction.deleteMany({ where: { userId: req.session.userId! } });
  res.json({ deleted: count });
});
