import bcrypt from 'bcryptjs';
import { db } from '../src/db';
import { resetPractice } from '../src/modules/practice/service';

// Demo accounts only. Ada and Tunde are partners, Chioma has invited Ada, and Zainab is nobody's partner, to show the 403.
const passwordHash = await bcrypt.hash('Password123!', 10);

async function demoUser(firstName: string, lastName: string) {
  const email = `${firstName.toLowerCase()}@demo.test`;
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

const ada = await demoUser('Ada', 'Obi');
const tunde = await demoUser('Tunde', 'Bello');
const zainab = await demoUser('Zainab', 'Musa');
const chioma = await demoUser('Chioma', 'Nwosu');

const demoIds = [ada.id, tunde.id, zainab.id, chioma.id];
await db.partnership.deleteMany({
  where: { requesterId: { in: demoIds }, addresseeId: { in: demoIds } },
});
await db.partnership.create({
  data: {
    requesterId: ada.id,
    addresseeId: tunde.id,
    status: 'ACCEPTED',
    respondedAt: new Date(),
    addresseeShare: 'TOTALS',
  },
});
await db.partnership.create({ data: { requesterId: chioma.id, addresseeId: ada.id } });
await db.$disconnect();
console.log('Seeded ada@demo.test, tunde@demo.test, chioma@demo.test and zainab@demo.test (password: Password123!)');
