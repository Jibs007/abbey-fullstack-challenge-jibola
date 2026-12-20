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
import { SESSION_COOKIE } from '../../session';
import { toPublicUser } from '../me/routes';

const email = z.string().trim().toLowerCase().pipe(z.email());
const registerBody = z.object({
  email,
  // bcrypt ignores everything after 72 bytes, so longer passwords are refused.
  password: z
    .string()
    .refine(isStrongPassword, 'Use 8+ characters with upper and lower case, a number and a symbol')
    .refine((p) => Buffer.byteLength(p) <= 72, 'Too long'),
});
const loginBody = z.object({ email, password: z.string() });

// Compared against when the email is unknown, so both failures take equally long.
const dummyHash = bcrypt.hashSync('no-such-user', 10);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts, try again later' } },
});

// A fresh session id on login stops an attacker reusing one they planted earlier.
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
  const user = await db.user.findUnique({ where: { email: 'ada@demo.test' } });
  if (!user) throw new HttpError(503, 'DEMO_NOT_READY', 'Demo data is missing, run npm run db:seed');
  await startSession(req, user.id);
  res.json({ user: toPublicUser(user) });
});
