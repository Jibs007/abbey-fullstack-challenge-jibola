import { Router } from 'express';
import { z } from 'zod';
import { accountQuery, rangeQuery } from '../../dates';
import { spendCards, summaryFor } from './service';

const summaryQuery = rangeQuery.and(accountQuery).and(
  z.object({ groupBy: z.enum(['day', 'week', 'month', 'year']).default('day') }),
);

export const summaryRoutes = Router();

summaryRoutes.get('/', async (req, res) => {
  const { from, to, groupBy, account } = summaryQuery.parse(req.query);
  res.json(await summaryFor(req.session.userId!, { from, to }, groupBy, account));
});

summaryRoutes.get('/cards', async (req, res) => {
  const { account } = accountQuery.parse(req.query);
  res.json(await spendCards(req.session.userId!, account));
});
