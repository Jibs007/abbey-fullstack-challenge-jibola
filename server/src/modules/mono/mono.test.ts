import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';

vi.hoisted(() => {
  process.env.MONO_PUBLIC_KEY = 'test_pk_fake';
  process.env.MONO_SECRET_KEY = 'test_sk_fake';
  process.env.MONO_BASE_URL = 'https://mono.test';
});

import { app } from '../../app';
import { db } from '../../db';
import { sessionStore } from '../../session';

const run = crypto.randomUUID();
const realFetch = globalThis.fetch;
const calls: string[] = [];
let status = 'PROCESSING';
let currency = 'NGN';
let retrieved = ['balance'];
let server: Server;
let base: string;

const reply = (body: unknown, code = 200) => new Response(JSON.stringify(body), { status: code });

function fakeMono(url: string, init?: RequestInit) {
  const path = url.replace('https://mono.test/v2/accounts', '');
  calls.push(`${init?.method} ${path}`);
  if (path === '/auth') {
    const { code } = JSON.parse(String(init?.body));
    return code === 'good' ? reply({ data: { id: `mono-${run}` } }) : reply({ message: 'bad code' }, 400);
  }
  if (path.endsWith('/unlink')) return reply({ status: 'successful' });
  if (path.includes('/transactions') && !retrieved.includes('transactions')) {
    return reply({ status: 'successful', message: 'No transactions found', meta: null });
  }
  if (path.includes('/transactions')) {
    return reply({
      data: [
        { id: 't1', narration: 'UBER TRIP', amount: 500_000, type: 'debit', date: '2026-12-01T10:00:00Z', category: null },
        { id: 't2', narration: 'SALARY DEC', amount: 9_000_000_000, type: 'credit', date: '2026-12-02T10:00:00Z', category: 'unknown' },
      ],
    });
  }
  return reply({
    data: {
      account: { name: 'Samuel', currency, account_number: '0123456789', bvn: '2222', balance: 1_000_000, type: 'SAVINGS_ACCOUNT', institution: { name: 'GTBank' } },
      meta: { data_status: status, retrieved_data: retrieved },
    },
  });
}

async function signUp(name: string) {
  let cookie = '';
  const call = async (method: string, path: string, body?: unknown) => {
    const res = await realFetch(base + path, {
      method,
      headers: { 'content-type': 'application/json', cookie },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    cookie ||= res.headers.get('set-cookie')?.split(';')[0] ?? '';
    const text = await res.text();
    return { status: res.status, text, body: text ? JSON.parse(text) : null };
  };
  await call('POST', '/auth/register', { email: `${name}-${run}@example.test`, password: 'Password123!' });
  return call;
}

beforeAll(async () => {
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => fakeMono(String(url), init));
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await db.user.deleteMany({ where: { email: { endsWith: `${run}@example.test` } } });
  await db.$disconnect();
  sessionStore.close();
  server.close();
});

test('link, wait, sync once, and unlink', async () => {
  const [ada, eve] = await Promise.all([signUp('ada'), signUp('eve')]);
  expect((await ada('POST', '/mono/exchange', { code: 'old' })).body.error.code).toBe('LINK_EXPIRED');

  const linked = await ada('POST', '/mono/exchange', { code: 'good' });
  expect(linked.body).toMatchObject({ dataStatus: 'PROCESSING', imported: 0 });
  status = 'AVAILABLE';
  expect((await ada('POST', `/mono/${linked.body.id}/sync`)).body).toMatchObject({ dataStatus: 'PROCESSING', imported: 0 });
  retrieved = ['balance', 'transactions'];
  expect((await ada('POST', `/mono/${linked.body.id}/sync`)).body.imported).toBe(2);
  expect((await ada('POST', `/mono/${linked.body.id}/sync`)).body.imported).toBe(0);

  const accounts = await ada('GET', '/accounts');
  expect(accounts.body.accounts[0]).toMatchObject({ institutionName: 'GTBank', last4: '6789', type: 'Savings', balanceKobo: 1_000_000 });
  expect(accounts.text).not.toMatch(/0123456789|2222|mono-/);
  const { items } = (await ada('GET', '/transactions?from=2026-01-01&to=2026-12-31')).body;
  expect(items.map((t: { category: string }) => t.category).sort()).toEqual(['income', 'transport']);

  expect((await eve('POST', `/mono/${linked.body.id}/sync`)).status).toBe(404);
  expect((await eve('DELETE', `/accounts/${linked.body.id}`)).status).toBe(404);

  currency = 'USD';
  expect((await eve('POST', '/mono/exchange', { code: 'good' })).body.error.code).toBe('NAIRA_ONLY');
  expect((await eve('GET', '/accounts')).body.accounts).toEqual([]);
  currency = 'NGN';
  calls.length = 0;

  const shared = await eve('POST', '/mono/exchange', { code: 'good' });
  const unlinks = () => calls.filter((call) => call.endsWith('/unlink')).length;
  expect((await ada('DELETE', `/accounts/${linked.body.id}`)).status).toBe(204);
  expect(unlinks()).toBe(0);
  expect((await ada('GET', '/transactions?from=2020-01-01&to=2029-12-31')).body.total).toBe(0);
  expect((await eve('DELETE', `/accounts/${shared.body.id}`)).status).toBe(204);
  expect(unlinks()).toBe(1);
});
