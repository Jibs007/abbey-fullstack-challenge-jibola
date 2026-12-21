import type { TxType } from '@prisma/client';
import { DAY_MS, lagosDay, startOfLagosDay } from '../../dates';
import { categorise } from '../transactions/categorise';

type Spend = { weight: number; min: number; max: number; narrations: string[] };

const DAILY: Record<string, Spend> = {
  food: { weight: 36, min: 1500, max: 9000, narrations: ['POS PURCHASE CHICKEN REPUBLIC LEKKI', 'CHOWDECK ORDER LAGOS', 'POS PURCHASE SHOPRITE IKEJA', 'GLOVO LAGOS', 'POS PURCHASE FOODCO YABA'] },
  transport: { weight: 26, min: 800, max: 5000, narrations: ['BOLT RIDE LAGOS', 'UBER TRIP LAGOS', 'INDRIVE LAGOS', 'POS PURCHASE OANDO FUEL'] },
  transfers: { weight: 12, min: 2000, max: 15000, narrations: ['NIP TRF TO ADEBAYO O.', 'NIP TRF TO CHIOMA N.', 'NIP TRF TO MUSA I.'] },
  shopping: { weight: 8, min: 4000, max: 25000, narrations: ['JUMIA ORDER', 'KONGA.COM', 'PAYSTACK CHECKOUT'] },
  entertainment: { weight: 6, min: 2000, max: 9000, narrations: ['FILMHOUSE CINEMAS LEKKI', 'SPORTYBET DEPOSIT'] },
  cash: { weight: 5, min: 5000, max: 20000, narrations: ['ATM WITHDRAWAL VI', 'POS WITHDRAWAL SURULERE'] },
  bills: { weight: 4, min: 500, max: 3000, narrations: ['MTN AIRTIME', 'AIRTEL DATA'] },
  health: { weight: 3, min: 2000, max: 12000, narrations: ['HEALTHPLUS PHARMACY'] },
};

const MONTHLY: [number, string, number][] = [
  [2, 'DSTV SUBSCRIPTION', 19000],
  [4, 'SPOTIFY NG', 1300],
  [5, 'IKEDC PREPAID 0123', 20000],
  [9, 'NETFLIX.COM', 7000],
  [12, 'SPECTRANET INTERNET', 18000],
  [26, 'PIGGYVEST AUTOSAVE', 40000],
  [28, 'SMS ALERT CHARGE', 50],
];

const UNSORTED: [number, string, number][] = [
  [0, '0000132312091322 REV', 26.88],
  [1, 'PG00001', 5000],
  [4, 'WEB PMT REF 77812009 KORAVEND', 9500],
  [5, 'WEB PMT REF 77940316 KORAVEND', 12500],
  [6, 'MC LOC 4420 VI LAG', 7723],
];

const TODAY: [number, TxType, string, number][] = [
  [0.8, 'CREDIT', 'NIP TRF FROM FUNKE A.', 25000],
  [0.86, 'DEBIT', 'BOLT RIDE LAGOS', 3200],
  [0.92, 'DEBIT', 'POS PURCHASE CHICKEN REPUBLIC LEKKI', 5800],
  [0.97, 'DEBIT', 'JUMIA ORDER', 14500],
];

function seededRandom(seed: string) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generatePractice(seed: string, months: number, now = new Date()) {
  const random = seededRandom(seed);
  const between = (min: number, max: number) => min + random() * (max - min);
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)];

  const salary = 350_000 + Math.floor(random() * 26) * 10_000;
  const budgetScale = salary / 700_000;
  const taste = Object.entries(DAILY).map(([name, spend]) => ({
    name,
    ...spend,
    weight: spend.weight * between(0.5, 1.6),
  }));
  const totalWeight = taste.reduce((sum, t) => sum + t.weight, 0);
  const pickSpend = () => {
    let left = random() * totalWeight;
    return taste.find((t) => (left -= t.weight) < 0) ?? taste[0];
  };

  const txs: { type: TxType; amountKobo: bigint; narration: string; category: string; date: Date; bank: number }[] = [];
  const add = (day: string, type: TxType, narration: string, naira: number) => {
    const date = new Date(startOfLagosDay(day).getTime() + between(7, 22) * 60 * 60 * 1000);
    const bank = type === 'CREDIT' || random() < 0.65 ? 0 : 1;
    if (date > now) return;
    const amountKobo = BigInt(Math.round(naira * 100));
    txs.push({ type, amountKobo, narration, category: categorise(narration, type), date, bank });
  };

  const first = new Date(now);
  first.setUTCMonth(first.getUTCMonth() - months);
  for (let t = startOfLagosDay(lagosDay(first)).getTime(); t <= now.getTime(); t += DAY_MS) {
    const day = lagosDay(new Date(t));
    const dayOfMonth = Number(day.slice(8));
    const december = day.slice(5, 7) === '12';
    const weekend = [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay());

    if (dayOfMonth === (december ? 18 : 25)) add(day, 'CREDIT', 'SALARY PAYMENT ACME LTD', salary);
    if (random() < 1 / 15) add(day, 'CREDIT', 'NIP TRF FROM FUNKE A.', Math.round(between(5, 50)) * 1000);
    for (const [dueDay, narration, naira] of MONTHLY) {
      if (dayOfMonth === dueDay) add(day, 'DEBIT', narration, naira);
    }

    const count = 2 + Math.floor(random() * 3) + (weekend ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const spend = pickSpend();
      const festive = december && (spend.name === 'food' || spend.name === 'entertainment') ? 1.4 : 1;
      const naira = (spend.min + random() ** 2 * (spend.max - spend.min)) * budgetScale * festive;
      add(day, 'DEBIT', pick(spend.narrations), Math.ceil(naira / 50) * 50);
      if (spend.name === 'transfers') add(day, 'DEBIT', 'NIP TRANSFER CHARGE', 26.88);
    }
  }
  for (const [daysAgo, narration, naira] of UNSORTED) {
    const date = new Date(now.getTime() - daysAgo * DAY_MS - 60_000);
    txs.push({ type: 'DEBIT', amountKobo: BigInt(Math.round(naira * 100)), narration, category: 'other', date, bank: daysAgo < 3 ? 0 : 1 });
  }

  const today = startOfLagosDay(lagosDay(now)).getTime();
  for (const [partOfDay, type, narration, naira] of TODAY) {
    const date = new Date(today + partOfDay * (now.getTime() - today));
    const amountKobo = BigInt(Math.round((naira * budgetScale) / 50) * 5000);
    txs.push({ type, amountKobo, narration, category: categorise(narration, type), date, bank: 0 });
  }

  const balance = (min: number, max: number) => BigInt(Math.round(between(min, max) * 100));
  const banks = [
    { institutionName: 'GTBank', accountType: 'Savings', accountNumberLast4: '4821', balanceKobo: balance(150_000, 450_000) },
    { institutionName: 'Access Bank', accountType: 'Current', accountNumberLast4: '0937', balanceKobo: balance(40_000, 180_000) },
  ];
  return { banks, txs };
}
