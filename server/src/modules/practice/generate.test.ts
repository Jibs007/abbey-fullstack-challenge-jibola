import { expect, test } from 'vitest';
import { lagosDay } from '../../dates';
import { categorise } from '../transactions/categorise';
import { generatePractice } from './generate';

const now = new Date('2026-12-20T11:00:00Z');
const { banks, txs } = generatePractice('chris@mirror.com', 3, now);

test('the same seed gives the same data', () => {
  expect(generatePractice('chris@mirror.com', 3, now).txs).toEqual(txs);
  expect(generatePractice('tunde@example.com', 3, now).txs).not.toEqual(txs);
});

test('data is believable', () => {
  expect(txs.every((t) => t.date <= now && t.amountKobo > 0n)).toBe(true);
  expect(txs.filter((t) => t.category === 'income')).toHaveLength(4);
  const unsorted = txs.filter((t) => t.category === 'other');
  expect(unsorted).toHaveLength(5);
  expect(unsorted.every((t) => categorise(t.narration, 'DEBIT') === 'other')).toBe(true);
  expect(new Set(txs.map((t) => t.bank)).size).toBe(banks.length);
  const sum = (type: string) => txs.filter((t) => t.type === type).reduce((s, t) => s + Number(t.amountKobo), 0);
  const ratio = sum('DEBIT') / sum('CREDIT');
  expect(ratio).toBeGreaterThan(0.4);
  expect(ratio).toBeLessThan(1.1);
});

test('there is always spending today, even early on a Monday', () => {
  const monday = new Date('2026-12-21T06:00:00Z');
  const today = generatePractice('chris@mirror.com', 3, monday).txs.filter((t) => lagosDay(t.date) === '2026-12-21');
  expect(today.filter((t) => t.type === 'DEBIT').length).toBeGreaterThanOrEqual(3);
  expect(today.some((t) => t.type === 'CREDIT')).toBe(true);
  expect(today.every((t) => t.date <= monday)).toBe(true);
});
