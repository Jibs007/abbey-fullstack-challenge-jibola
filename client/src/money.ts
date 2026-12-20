const format = (decimals: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency', currency: 'NGN', currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  });
const whole = format(0);
const exact = format(2);

/** Whole naira, except small charges such as ₦26.88. */
export const naira = (kobo: number) =>
  (kobo !== 0 && Math.abs(kobo) < 10_000 ? exact : whole).format(kobo / 100);
