const LABELS = {
  food: 'Food',
  transport: 'Transport',
  bills: 'Bills',
  shopping: 'Shopping',
  transfers: 'Transfers',
  entertainment: 'Entertainment',
  savings: 'Savings',
  health: 'Health',
  education: 'Education',
  fees: 'Fees',
  cash: 'Cash',
  income: 'Income',
  other: 'Other',
};

export const CATEGORY_STYLE: Record<string, { label: string; colour: string }> = Object.fromEntries(
  Object.entries(LABELS).map(([id, label]) => [id, { label, colour: `var(--cat-${id})` }]),
);
export const CATEGORY_IDS = Object.keys(LABELS);
