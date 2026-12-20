import { expect, test } from 'vitest';
import { categorise, classify, ruleKey } from './categorise';

test.each([
  ['GLOVO LAGOS', 'food'], // contains "glo"
  ['GLO DATA BUNDLE', 'bills'],
  ['MTN08031234567', 'bills'],
  ['BOLT FOOD LAGOS', 'food'],
  ['BOLT RIDE LAGOS', 'transport'],
  ['PRIVATE CURRENT ACCOUNT', 'other'], // contains "vat" and "rent"
  ['NIP TRANSFER CHARGE', 'fees'],
  ['NIP TRF TO ADEBAYO O.', 'transfers'],
  ['PG00001', 'other'],
])('debit %s is %s', (narration, category) => {
  expect(categorise(narration, 'DEBIT')).toBe(category);
});

test('a known Mono category wins, an unknown one falls back to keywords', () => {
  expect(categorise('UBER TRIP', 'DEBIT', 'groceries')).toBe('food');
  expect(categorise('UBER TRIP', 'DEBIT', 'unknown')).toBe('transport');
  expect(categorise('UBER TRIP', 'DEBIT', null)).toBe('transport');
});

test('credits are income unless they are transfers', () => {
  expect(categorise('NIP TRF SALARY DEC', 'CREDIT')).toBe('income');
  expect(categorise('NIP TRF FROM FUNKE', 'CREDIT')).toBe('transfers');
  expect(categorise('JUMIA REFUND', 'CREDIT', 'online_payments')).toBe('income');
});

test.each([
  ['POS PURCHASE CHICKEN REPUBLIC LEKKI', 'chicken republic lekki'],
  ['PG00001', 'pg#'],
  ['WEB PMT REF 77812009', ''], // only a number is left, so there is nothing safe to match on
])('rule key of %s is "%s"', (narration, key) => {
  expect(ruleKey(narration)).toBe(key);
});

test('own rule, then Mono, then keywords', () => {
  const rules = new Map([['uber trip', 'bills']]);
  expect(classify(rules, 'UBER TRIP', 'DEBIT', 'groceries')).toEqual({ category: 'bills', categorySource: 'USER' });
  expect(classify(new Map(), 'UBER TRIP', 'DEBIT', 'groceries')).toEqual({ category: 'food', categorySource: 'MONO' });
  expect(classify(new Map(), 'UBER TRIP', 'DEBIT')).toEqual({ category: 'transport', categorySource: 'RULES' });
});
