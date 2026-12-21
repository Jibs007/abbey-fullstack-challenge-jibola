import bcrypt from 'bcryptjs';
import { db } from '../src/db';
import { resetPractice } from '../src/modules/practice/service';

const passwordHash = await bcrypt.hash('Password123!', 10);

async function demoUser(email: string, firstName: string, lastName: string) {
  const details = {
    passwordHash, firstName, lastName,
    name: `${firstName} ${lastName}`,
    phone: '+2348030000000',
    dateOfBirth: new Date('1996-05-14'),
    stateOfResidence: 'Lagos',
    consentAt: new Date(),
    onboardingStep: 'DONE' as const,
  };
  const user = await db.user.upsert({
    where: { email },
    update: details,
    create: { email, ...details },
  });
  await db.categoryRule.deleteMany({ where: { userId: user.id } });
  await resetPractice(user, 6);
  return user;
}

const chris = await demoUser('chris@mirror.com', 'Christantus', 'Odimma');
const tunde = await demoUser('tunde@example.com', 'Tunde', 'Bello');
const zainab = await demoUser('zainab@example.com', 'Zainab', 'Musa');
const chioma = await demoUser('chioma@example.com', 'Chioma', 'Nwosu');

const demoIds = [chris.id, tunde.id, zainab.id, chioma.id];
await db.partnership.deleteMany({
  where: { requesterId: { in: demoIds }, addresseeId: { in: demoIds } },
});
await db.partnership.create({
  data: {
    requesterId: chris.id,
    addresseeId: tunde.id,
    status: 'ACCEPTED',
    respondedAt: new Date(),
    addresseeShare: 'TOTALS',
  },
});
await db.partnership.create({ data: { requesterId: chioma.id, addresseeId: chris.id } });
await db.$disconnect();
console.log('Seeded chris@mirror.com, tunde@example.com, chioma@example.com and zainab@example.com (password: Password123!)');
