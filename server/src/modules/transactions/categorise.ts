import type { CategorySource, TxType } from '@prisma/client';

export const CATEGORIES = [
  'food', 'transport', 'bills', 'entertainment', 'shopping', 'health', 'education',
  'transfers', 'savings', 'fees', 'cash', 'income', 'other',
] as const;
export type Category = (typeof CATEGORIES)[number];

const FROM_MONO: Record<string, Category> = {
  food: 'food',
  groceries: 'food',
  transportation: 'transport',
  utility: 'bills',
  phone_internet: 'bills',
  rent_maintenance: 'bills',
  bills: 'bills',
  entertainment: 'entertainment',
  leisure_activities: 'entertainment',
  betting_deposit: 'entertainment',
  online_payments: 'shopping',
  healthcare: 'health',
  personal_care: 'health',
  education: 'education',
  transfer: 'transfers',
  gifts_donations: 'transfers',
  savings: 'savings',
  investment_deposit: 'savings',
  loan_repayment: 'savings',
  bank_charge: 'fees',
  bank_charges: 'fees',
  cash_withdrawal: 'cash',
};

// Whole words only, so "glo" does not match "Glovo". Digits may touch a word ("MTN0803").
const words = (list: string) => new RegExp(`(?<![a-z])(?:${list})(?![a-z])`, 'i');

const TRANSFERS = words('nip|trf|transfer|gift');
const SALARY = words('salary|payroll');

// The first match wins, so specific merchants come before generic words like "transfer".
const KEYWORDS: [Category, RegExp][] = [
  ['fees', words('sms alert|charges?|fee|commission|vat|stamp duty')],
  ['savings', words('piggyvest|cowrywise|risevest|bamboo|loan repay(?:ment)?')],
  ['food', words("chicken republic|kfc|domino'?s|shoprite|spar|eatery|restaurant|bukka|foodco|chowdeck|glovo|bolt food")],
  ['transport', words('uber|bolt|indrive|lag ride|brt|fuel|petrol|total ?energies|oando|mobil')],
  ['bills', words('ikedc|eko disco|ekedc|dstv|gotv|mtn|airtel|glo|9mobile|spectranet|rent|data|airtime')],
  ['entertainment', words('netflix|spotify|showmax|cinemas?|filmhouse|bet9ja|sportybet')],
  ['health', words('pharmacy|hospital|clinic|gym')],
  ['education', words('school|tuition|udemy|coursera')],
  ['cash', words('atm|pos withdrawal|cash wdl')],
  ['shopping', words('jumia|konga|paystack|flutterwave|amazon|aliexpress')],
  ['transfers', TRANSFERS],
];

export function categorise(narration: string, type: TxType, monoCategory?: string | null): Category {
  const mapped = FROM_MONO[monoCategory?.toLowerCase() ?? ''];
  if (type === 'CREDIT') {
    if (SALARY.test(narration)) return 'income';
    return mapped === 'transfers' || TRANSFERS.test(narration) ? 'transfers' : 'income';
  }
  return mapped ?? KEYWORDS.find(([, pattern]) => pattern.test(narration))?.[0] ?? 'other';
}

/**
 * What "always for this narration" matches on: "POS PURCHASE KFC 0123" becomes "kfc #".
 * Empty when no words are left, because a bare reference number would match unrelated payments.
 */
export function ruleKey(narration: string): string {
  const key = narration
    .toLowerCase()
    .replace(/\d+/g, '#')
    .replace(/(?<![a-z])(?:pos purchase|web pmt|nip trf|trf|ref)(?![a-z])/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return /[a-z]/.test(key) ? key : '';
}

/** The user's own rules come first, then Mono's category, then keywords. */
export function classify(
  rules: Map<string, string>,
  narration: string,
  type: TxType,
  monoCategory?: string | null,
): { category: string; categorySource: CategorySource } {
  const own = rules.get(ruleKey(narration));
  if (own) return { category: own, categorySource: 'USER' };
  const category = categorise(narration, type, monoCategory);
  const fromMono = category === FROM_MONO[monoCategory?.toLowerCase() ?? ''];
  return { category, categorySource: fromMono ? 'MONO' : 'RULES' };
}
