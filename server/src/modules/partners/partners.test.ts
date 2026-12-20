import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { app } from '../../app';
import { db } from '../../db';
import { sessionStore } from '../../session';

const run = crypto.randomUUID();
let server: Server;
let base: string;

async function signUp(name: string) {
  const email = `${name}-${run}@example.test`;
  let cookie = '';
  const call = async (method: string, path: string, body?: unknown) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'content-type': 'application/json', cookie },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    cookie ||= res.headers.get('set-cookie')?.split(';')[0] ?? '';
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  };
  const { body } = await call('POST', '/auth/register', { email, password: 'Password123!' });
  return { id: body.user.id as string, email, call };
}

beforeAll(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});

afterAll(async () => {
  await db.user.deleteMany({ where: { email: { endsWith: `${run}@example.test` } } });
  await db.$disconnect();
  sessionStore.close();
  server.close();
});

test('partners share totals only with consent, and only while they are partners', async () => {
  const [ada, tunde, eve] = await Promise.all([signUp('ada'), signUp('tunde'), signUp('eve')]);
  expect((await tunde.call('POST', '/practice/generate', {})).status).toBe(201);
  const compare = `/partners/${tunde.id}/compare`;

  const invite = await ada.call('POST', '/partners/invite', { email: tunde.email });
  expect(invite.status).toBe(201);
  const path = `/partners/${invite.body.partnershipId}`;
  expect((await ada.call('GET', compare)).status).toBe(403); // not accepted yet
  expect((await tunde.call('POST', '/partners/invite', { email: ada.email })).status).toBe(409);
  expect((await ada.call('POST', '/partners/invite', { email: ada.email })).status).toBe(400);

  // Nobody can accept, change or delete on someone else's behalf.
  expect((await ada.call('POST', `${path}/accept`)).status).toBe(404);
  expect((await eve.call('POST', `${path}/accept`)).status).toBe(404);
  expect((await eve.call('PATCH', path, { share: 'TOTALS' })).status).toBe(404);
  expect((await eve.call('DELETE', path)).status).toBe(404);

  expect((await tunde.call('POST', `${path}/accept`)).status).toBe(204);
  const percentages = await ada.call('GET', compare);
  expect(percentages.status).toBe(200);
  expect(percentages.body.partner.byCategory.length).toBeGreaterThan(0);
  expect(JSON.stringify(percentages.body.partner)).not.toMatch(/Kobo|narration|txCount/);

  // Ada changes what Ada shares, which must not widen what she sees of Tunde.
  await ada.call('PATCH', path, { share: 'TOTALS' });
  expect((await ada.call('GET', compare)).body.partner.totals).toBeNull();
  await tunde.call('PATCH', path, { share: 'TOTALS' });
  expect((await ada.call('GET', compare)).body.partner.totals.spentKobo).toBeGreaterThan(0);

  expect((await ada.call('GET', `${compare}?period=day`)).status).toBe(400);
  expect((await eve.call('GET', compare)).status).toBe(403);
  expect((await tunde.call('DELETE', path)).status).toBe(204);
  expect((await ada.call('GET', compare)).status).toBe(403);
});

test('people only see their own transactions', async () => {
  const [owner, other] = await Promise.all([signUp('owner'), signUp('other')]);
  const { created } = (await owner.call('POST', '/practice/generate', { months: 1 })).body;
  const list = '/transactions?from=2020-01-01&to=2029-12-31';
  expect((await owner.call('GET', list)).body.total).toBe(created);
  expect((await other.call('GET', list)).body.total).toBe(0);
  await other.call('DELETE', '/transactions');
  expect((await owner.call('GET', list)).body.total).toBe(created);
  await owner.call('POST', '/practice/generate', { months: 1 });
  expect((await owner.call('GET', list)).body.total).toBe(created); // replaced, not doubled
});

test('onboarding: profile first, then banks', async () => {
  const user = await signUp('new');
  const profile = {
    firstName: 'Ada', lastName: 'Obi', phone: '0803 123 4567', dateOfBirth: '1998-04-12',
    stateOfResidence: 'Lagos', consent: true,
  };
  expect((await user.call('POST', '/me/onboarding/complete')).status).toBe(409);
  for (const bad of [{ phone: '12345' }, { dateOfBirth: '2015-01-01' }, { stateOfResidence: 'Texas' }, { consent: false }]) {
    expect((await user.call('PATCH', '/me/profile', { ...profile, ...bad })).status).toBe(400);
  }
  const saved = (await user.call('PATCH', '/me/profile', profile)).body.user;
  expect(saved).toMatchObject({ name: 'Ada Obi', phone: '+2348031234567', dateOfBirth: '1998-04-12', onboardingStep: 'LINK_BANK' });
  await user.call('POST', '/practice/generate', {});
  expect((await user.call('GET', '/me')).body.user.onboardingStep).toBe('DONE');
});

test('accounts, filters, paging and category corrections', async () => {
  const [owner, other] = await Promise.all([signUp('banks'), signUp('stranger')]);
  await owner.call('POST', '/practice/generate', { months: 2 });
  await other.call('POST', '/practice/generate', { months: 2 });
  const range = 'from=2020-01-01&to=2029-12-31';
  const list = async (query: string) => (await owner.call('GET', `/transactions?${range}&${query}`)).body;

  const { accounts, totalBalanceKobo } = (await owner.call('GET', '/accounts')).body;
  expect(accounts).toHaveLength(2);
  expect(totalBalanceKobo).toBe(accounts[0].balanceKobo + accounts[1].balanceKobo);

  // Each bank's figures add up to the whole, and a stranger's bank shows nothing.
  const all = await list('limit=100');
  const [one, two] = [await list(`account=${accounts[0].id}`), await list(`account=${accounts[1].id}`)];
  expect(one.total + two.total).toBe(all.total);
  const card = async (account: string) => (await owner.call('GET', `/summary/cards?account=${account}`)).body.month;
  const [whole, a, b] = [await card('all'), await card(accounts[0].id), await card(accounts[1].id)];
  expect(a.spentKobo + b.spentKobo).toBe(whole.spentKobo);
  const month = (await owner.call('GET', '/summary?period=month')).body.totals;
  expect(whole).toEqual({ spentKobo: month.spentKobo, receivedKobo: month.receivedKobo, txCount: month.txCount });
  const strangers = (await other.call('GET', '/accounts')).body.accounts[0].id;
  expect((await list(`account=${strangers}`)).total).toBe(0);

  const seen = new Set<string>();
  for (let cursor = ''; ; ) {
    const page = await list(`limit=37${cursor && `&cursor=${cursor}`}`);
    for (const item of page.items) seen.add(item.id);
    if (!page.nextCursor) break;
    cursor = page.nextCursor;
  }
  expect(seen.size).toBe(all.total);

  const unsorted = await list('category=other');
  expect(unsorted.total).toBe(4);
  const pg = (await list('q=pg0')).items[0];
  expect((await other.call('PATCH', `/transactions/${pg.id}`, { category: 'food' })).status).toBe(404);
  expect((await owner.call('PATCH', `/transactions/${pg.id}`, { category: 'nonsense' })).status).toBe(400);
  expect((await owner.call('PATCH', `/transactions/${pg.id}`, { category: 'bills', applyToSimilar: true })).body.updated).toBe(1);

  // "Always" moves every similar one, and is remembered for new transactions, for this user only.
  const bolt = await list('q=bolt%20ride');
  const moved = await owner.call('PATCH', `/transactions/${bolt.items[0].id}`, { category: 'savings', applyToSimilar: true });
  expect(moved.body.updated).toBe(bolt.total);
  await owner.call('POST', '/practice/generate', { months: 2 });
  expect((await list('category=other')).total).toBe(3);
  expect((await list('q=bolt%20ride')).items.every((t: { category: string }) => t.category === 'savings')).toBe(true);
  const theirs = (await other.call('GET', `/transactions?${range}&q=bolt%20ride`)).body.items;
  expect(theirs.every((t: { category: string }) => t.category === 'transport')).toBe(true);
});
