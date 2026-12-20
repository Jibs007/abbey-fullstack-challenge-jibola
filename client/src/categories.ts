import {
  ArrowLeftRight,
  BadgePercent,
  Banknote,
  Car,
  Clapperboard,
  Ellipsis,
  GraduationCap,
  HandCoins,
  HeartPulse,
  PiggyBank,
  ReceiptText,
  ShoppingBag,
  Utensils,
  type LucideIcon,
} from 'lucide-react';

const CATEGORIES = {
  food: { label: 'Food', icon: Utensils },
  transport: { label: 'Transport', icon: Car },
  bills: { label: 'Bills', icon: ReceiptText },
  shopping: { label: 'Shopping', icon: ShoppingBag },
  transfers: { label: 'Transfers', icon: ArrowLeftRight },
  entertainment: { label: 'Entertainment', icon: Clapperboard },
  savings: { label: 'Savings', icon: PiggyBank },
  health: { label: 'Health', icon: HeartPulse },
  education: { label: 'Education', icon: GraduationCap },
  fees: { label: 'Fees', icon: BadgePercent },
  cash: { label: 'Cash', icon: Banknote },
  income: { label: 'Income', icon: HandCoins },
  other: { label: 'Other', icon: Ellipsis },
};

export const CATEGORY_STYLE: Record<string, { label: string; icon: LucideIcon; colour: string }> = Object.fromEntries(
  Object.entries(CATEGORIES).map(([id, category]) => [id, { ...category, colour: `var(--cat-${id})` }]),
);
export const CATEGORY_IDS = Object.keys(CATEGORIES);
