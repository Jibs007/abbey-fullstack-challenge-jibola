import type { User } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { lagosDay } from '../../dates';
import { db } from '../../db';
import { HttpError } from '../../middleware/errors';
import { STATES } from './states';

const isAdult = (born: string) => {
  const today = lagosDay(new Date());
  return born <= `${Number(today.slice(0, 4)) - 18}${today.slice(4)}`;
};

const personName = z.string().trim().min(1).max(60);
const profileBody = z.object({
  firstName: personName,
  lastName: personName,
  phone: z
    .string()
    .transform((phone) => phone.replace(/[\s-]/g, '').replace(/^0/, '+234'))
    .pipe(z.string().regex(/^\+234[789]\d{9}$/, 'Enter a Nigerian mobile number, like +234 803 123 4567')),
  dateOfBirth: z.iso
    .date()
    .refine((born) => born >= '1900-01-01', 'Enter a real date of birth')
    .refine(isAdult, 'You must be 18 or older'),
  stateOfResidence: z.enum(STATES),
  consent: z.literal(true, 'Please agree before continuing'),
});

/** Fields are picked one by one so the password hash can never slip out. */
export const toPublicUser = (user: User) => ({
  id: user.id,
  email: user.email,
  name: user.name,
  firstName: user.firstName,
  lastName: user.lastName,
  phone: user.phone,
  dateOfBirth: user.dateOfBirth?.toISOString().slice(0, 10) ?? null,
  stateOfResidence: user.stateOfResidence,
  onboardingStep: user.onboardingStep,
});

async function currentUser(id: string) {
  const user = await db.user.findUnique({ where: { id } });
  if (!user) throw new HttpError(401, 'UNAUTHENTICATED', 'Please log in');
  return user;
}

export const meRoutes = Router();

meRoutes.get('/', async (req, res) => {
  res.json({ user: toPublicUser(await currentUser(req.session.userId!)) });
});

meRoutes.patch('/profile', async (req, res) => {
  const { consent: _, dateOfBirth, ...profile } = profileBody.parse(req.body);
  const before = await currentUser(req.session.userId!);
  const user = await db.user.update({
    where: { id: before.id },
    data: {
      ...profile,
      name: `${profile.firstName} ${profile.lastName}`,
      dateOfBirth: new Date(dateOfBirth),
      consentAt: before.consentAt ?? new Date(),
      onboardingStep: before.onboardingStep === 'PROFILE' ? 'LINK_BANK' : before.onboardingStep,
    },
  });
  res.json({ user: toPublicUser(user) });
});

meRoutes.post('/onboarding/complete', async (req, res) => {
  const before = await currentUser(req.session.userId!);
  if (before.onboardingStep === 'PROFILE') {
    throw new HttpError(409, 'PROFILE_REQUIRED', 'Complete your profile first');
  }
  const user = await db.user.update({ where: { id: before.id }, data: { onboardingStep: 'DONE' } });
  res.json({ user: toPublicUser(user) });
});
