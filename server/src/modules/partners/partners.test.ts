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
  const { body } = await call('POST', '/auth/register', { name, email, password: 'Password123!' });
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
