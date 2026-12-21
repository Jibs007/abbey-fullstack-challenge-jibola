import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { app } from '../../app';
import { db } from '../../db';
import { sessionStore } from '../../session';

const email = `test-${crypto.randomUUID()}@example.test`;
const password = 'Password123!';
let server: Server;
let base: string;

beforeAll(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});

afterAll(async () => {
  await db.user.deleteMany({ where: { email } });
  await db.$disconnect();
  sessionStore.close();
  server.close();
});

const post = (path: string, body?: unknown, cookie = '') =>
  fetch(`${base}/auth${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify(body ?? {}),
  });
const me = (cookie = '') => fetch(`${base}/me`, { headers: { cookie } });
const cookieOf = (res: Response) => res.headers.get('set-cookie')!.split(';')[0];

test('register, log out, log in', async () => {
  expect((await me()).status).toBe(401);

  const registered = await post('/register', { email, password });
  expect(registered.status).toBe(201);
  expect(JSON.stringify(await registered.json())).not.toContain('passwordHash');
  const first = cookieOf(registered);
  expect((await me(first)).status).toBe(200);

  expect((await post('/logout', {}, first)).status).toBe(204);
  expect((await me(first)).status).toBe(401);

  const loggedIn = await post('/login', { email: email.toUpperCase(), password });
  expect(loggedIn.status).toBe(200);
  const second = cookieOf(loggedIn);
  expect(second).not.toBe(first);
  expect((await (await me(second)).json()).user.email).toBe(email);
  await post('/logout', {}, second);
});

test('bad input is refused', async () => {
  expect((await post('/register', { email, password })).status).toBe(409);
  expect((await post('/register', { email: 'a@b.co', password: 'short' })).status).toBe(400);
  for (const weak of ['password123!', 'PASSWORD123!', 'Password!!!!', 'Password1234', 'Pass12!']) {
    expect((await post('/register', { email: 'weak@example.test', password: weak })).status).toBe(400);
  }

  const wrongPassword = await post('/login', { email, password: 'wrong-password' });
  const wrongEmail = await post('/login', { email: `x${email}`, password });
  expect(wrongPassword.status).toBe(401);
  expect(await wrongPassword.json()).toEqual(await wrongEmail.json());
});

test('change password', async () => {
  const cookie = cookieOf(await post('/login', { email, password }));
  const other = cookieOf(await post('/login', { email, password }));
  const change = (body: unknown, as = cookie) => post('/password', body, as);

  expect((await post('/password', { currentPassword: password, newPassword: 'Another123!' })).status).toBe(401);
  const wrong = await change({ currentPassword: 'Nope123!', newPassword: 'Another123!' });
  expect(wrong.status).toBe(400);
  expect((await wrong.json()).error.field).toBe('currentPassword');
  expect((await change({ currentPassword: password, newPassword: 'weak' })).status).toBe(400);
  expect((await change({ currentPassword: password, newPassword: password })).status).toBe(400);

  expect((await change({ currentPassword: password, newPassword: 'Another123!' })).status).toBe(204);
  expect((await me(cookie)).status).toBe(200);
  expect((await me(other)).status).toBe(401);
  expect((await post('/login', { email, password })).status).toBe(401);
  expect((await post('/login', { email, password: 'Another123!' })).status).toBe(200);
});
