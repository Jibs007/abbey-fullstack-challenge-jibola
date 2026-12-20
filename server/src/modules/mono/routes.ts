import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { db } from '../../db';
import { HttpError } from '../../middleware/errors';
import { mono } from './client';
import { syncAccount } from './service';

const exchangeBody = z.object({ code: z.string().min(1).max(500) });

export const monoRoutes = Router();

monoRoutes.use(
  rateLimit({
    windowMs: 60_000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts, try again in a minute' } },
  }),
);

monoRoutes.post('/exchange', async (req, res) => {
  const { code } = exchangeBody.parse(req.body);
  const monoAccountId = await mono.exchange(code);
  res.status(201).json(await syncAccount(req.session.userId!, monoAccountId));
});

monoRoutes.post('/:id/sync', async (req, res) => {
  const link = await db.bankLink.findFirst({
    where: { id: req.params.id, userId: req.session.userId!, source: 'MONO' },
  });
  if (!link) throw new HttpError(404, 'NOT_FOUND', 'Linked bank not found');
  res.json(await syncAccount(link.userId, link.monoAccountId));
});
