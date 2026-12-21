import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { Router, type Request } from 'express';
import { rateLimit } from 'express-rate-limit';
import { promisify } from 'node:util';
import { z } from 'zod';
import { isStrongPassword } from '../../../../shared/password';
import { config } from '../../config';
import { db } from '../../db';
import { HttpError } from '../../middleware/errors';
import { requireAuth } from '../../middleware/requireAuth';
import { SESSION_COOKIE } from '../../session';
import { toPublicUser } from '../me/routes';

const email = z.string().trim().toLowerCase().pipe(z.email());
const newPassword = z
  .string()
  .refine(isStrongPassword, 'Use 8+ characters with upper and lower case, a number and a symbol')
  .refine((p) => Buffer.byteLength(p) <= 72, 'Too long');
const registerBody = z.object({ email, password: newPassword });
const passwordBody = z.object({ currentPassword: z.string(), newPassword });
const loginBody = z.object({ email, password: z.string() });

const DEMO_EMAILS = ['chris@mirror.com', 'tunde@example.com', 'chioma@example.com', 'zainab@example.com'];
const dummyHash = bcrypt.hashSync('no-such-user', 10);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts, try again later' } },
});

async function startSession(req: Request, userId: string) {
  await promisify(req.session.regenerate).call(req.session);
  req.session.userId = userId;
  await promisify(req.session.save).call(req.session);
}

export const authRoutes = Router();

authRoutes.post('/register', limiter, async (req, res) => {
  const { email, password } = registerBody.parse(req.body);
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await db.user
    .create({ data: { email, passwordHash } })
    .catch((err) => {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new HttpError(409, 'EMAIL_TAKEN', 'An account with that email already exists');
      }
      throw err;
    });
  await startSession(req, user.id);
  res.status(201).json({ user: toPublicUser(user) });
});

authRoutes.post('/login', limiter, async (req, res) => {
  const { email, password } = loginBody.parse(req.body);
  const found = await db.user.findUnique({ where: { email } });
  const matches = await bcrypt.compare(password, found?.passwordHash ?? dummyHash);
  if (!found || !matches) {
    throw new HttpError(401, 'BAD_CREDENTIALS', 'Wrong email or password');
  }
  await startSession(req, found.id);
  res.json({ user: toPublicUser(found) });
});

authRoutes.post('/logout', async (req, res) => {
  await promisify(req.session.destroy).call(req.session);
  res.clearCookie(SESSION_COOKIE);
  res.status(204).end();
});

authRoutes.post('/demo', limiter, async (req, res) => {
  if (!config.demoMode) throw new HttpError(404, 'NOT_FOUND', 'No such endpoint');
  const user = await db.user.findUnique({ where: { email: 'chris@mirror.com' } });
  if (!user) throw new HttpError(503, 'DEMO_NOT_READY', 'Demo data is missing, run npm run db:seed');
  await startSession(req, user.id);
  res.json({ user: toPublicUser(user) });
});

authRoutes.post('/password', requireAuth, limiter, async (req, res) => {
  const { currentPassword, newPassword } = passwordBody.parse(req.body);
  const user = await db.user.findUnique({ where: { id: req.session.userId! } });
  if (!user) throw new HttpError(401, 'UNAUTHENTICATED', 'Please log in');
  if (config.demoMode && DEMO_EMAILS.includes(user.email)) {
    throw new HttpError(403, 'DEMO_ACCOUNT', 'Demo accounts keep their password so everyone can log in');
  }
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new HttpError(400, 'WRONG_PASSWORD', 'Your current password is wrong', 'currentPassword');
  }
  if (currentPassword === newPassword) {
    throw new HttpError(400, 'SAME_PASSWORD', 'Choose a password you are not already using', 'newPassword');
  }
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(newPassword, 10) } });
  await db.$executeRaw`DELETE FROM "session" WHERE sess->>'userId' = ${user.id} AND sid <> ${req.sessionID}`;
  res.status(204).end();
});
