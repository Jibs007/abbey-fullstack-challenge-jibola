import { expect, test } from 'vitest';
import { categorise } from '../transactions/categorise';
import { generatePractice } from './generate';

const now = new Date('2026-12-20T11:00:00Z');
const { banks, txs } = generatePractice('ada@demo.test', 3, now);

test('the same seed gives the same data', () => {
  expect(generatePractice('ada@demo.test', 3, now).txs).toEqual(txs);
  expect(generatePractice('tunde@demo.test', 3, now).txs).not.toEqual(txs);
});

test('data is believable', () => {
  expect(txs.every((t) => t.date <= now && t.amountKobo > 0n)).toBe(true);
  expect(txs.filter((t) => t.category === 'income')).toHaveLength(4); // Sep, Oct, Nov and early Dec pay
  const unsorted = txs.filter((t) => t.category === 'other');
  expect(unsorted).toHaveLength(4);
  expect(unsorted.every((t) => categorise(t.narration, 'DEBIT') === 'other')).toBe(true);
  expect(new Set(txs.map((t) => t.bank)).size).toBe(banks.length);
  const sum = (type: string) => txs.filter((t) => t.type === type).reduce((s, t) => s + Number(t.amountKobo), 0);
  const ratio = sum('DEBIT') / sum('CREDIT');
  expect(ratio).toBeGreaterThan(0.4);
  expect(ratio).toBeLessThan(1.1);
});
