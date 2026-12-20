import { Router } from 'express';
import { z } from 'zod';
import { rangeQuery } from '../../dates';
import { summaryFor } from './service';

const summaryQuery = rangeQuery.and(
  z.object({ groupBy: z.enum(['day', 'week', 'month', 'year']).default('day') }),
);

export const summaryRoutes = Router();

summaryRoutes.get('/', async (req, res) => {
  const { from, to, groupBy } = summaryQuery.parse(req.query);
  res.json(await summaryFor(req.session.userId!, { from, to }, groupBy));
});
