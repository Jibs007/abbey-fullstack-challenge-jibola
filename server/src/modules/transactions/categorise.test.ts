import { expect, test } from 'vitest';
import { categorise } from './categorise';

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
