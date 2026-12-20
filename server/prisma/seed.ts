import bcrypt from 'bcryptjs';
import { db } from '../src/db';
import { resetPractice } from '../src/modules/practice/service';

// Demo accounts only. Ada and Tunde are partners; Zainab is not, to show the 403.
const passwordHash = await bcrypt.hash('Password123!', 10);

async function demoUser(name: string) {
  const email = `${name.toLowerCase()}@demo.test`;
  const user = await db.user.upsert({
    where: { email },
    update: { passwordHash },
    create: { name, email, passwordHash },
  });
  await resetPractice(user, 3);
  return user;
}

const ada = await demoUser('Ada');
const tunde = await demoUser('Tunde');
const zainab = await demoUser('Zainab');

const demoIds = [ada.id, tunde.id, zainab.id];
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
await db.$disconnect();
console.log('Seeded ada@demo.test, tunde@demo.test and zainab@demo.test (password: Password123!)');
