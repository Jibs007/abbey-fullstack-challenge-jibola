import express from 'express';
import helmet from 'helmet';
import { config } from './config';
import { errorHandler, HttpError } from './middleware/errors';
import { requireAuth } from './middleware/requireAuth';
import { accountRoutes } from './modules/accounts/routes';
import { authRoutes } from './modules/auth/routes';
import { meRoutes } from './modules/me/routes';
import { monoRoutes } from './modules/mono/routes';
import { partnerRoutes } from './modules/partners/routes';
import { practiceRoutes } from './modules/practice/routes';
import { summaryRoutes } from './modules/summary/routes';
import { transactionRoutes } from './modules/transactions/routes';
import { sessionMiddleware } from './session';

export const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/config', (_req, res) => {
  res.json({ demoMode: config.demoMode, monoPublicKey: config.mono?.publicKey ?? null });
});

app.use('/api', express.json(), sessionMiddleware);
app.use('/api/auth', authRoutes);
app.use('/api/me', requireAuth, meRoutes);
app.use('/api/accounts', requireAuth, accountRoutes);
app.use('/api/mono', requireAuth, monoRoutes);
app.use('/api/transactions', requireAuth, transactionRoutes);
app.use('/api/summary', requireAuth, summaryRoutes);
app.use('/api/practice', requireAuth, practiceRoutes);
app.use('/api/partners', requireAuth, partnerRoutes);
app.use('/api', () => {
  throw new HttpError(404, 'NOT_FOUND', 'No such endpoint');
});

app.use(errorHandler);
