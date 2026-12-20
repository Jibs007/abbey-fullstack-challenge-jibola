import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../db';
import { resetPractice } from './service';

const generateBody = z.object({ months: z.number().int().min(1).max(12).default(6) });

export const practiceRoutes = Router();

practiceRoutes.post('/generate', async (req, res) => {
  const { months } = generateBody.parse(req.body ?? {});
  const user = await db.user.findUniqueOrThrow({ where: { id: req.session.userId! } });
  res.status(201).json({ created: await resetPractice(user, months) });
});
