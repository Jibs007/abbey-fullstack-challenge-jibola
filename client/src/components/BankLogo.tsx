import { Landmark } from 'lucide-react';

const LOGOS = [
  'abbey', 'access', 'alat', 'carbon', 'citibank', 'ecobank', 'fairmoney', 'fcmb', 'fidelity', 'firstbank', 'globus',
  'gtbank', 'jaiz', 'keystone', 'kuda', 'lotus', 'moniepoint', 'opay', 'palmpay', 'parallex', 'polaris', 'premiumtrust',
  'providus', 'stanbic', 'standardchartered', 'sterling', 'suntrust', 'taj', 'titantrust', 'uba', 'unionbank', 'unity',
  'vfd', 'wema', 'zenith',
];
const OTHER_NAMES: Record<string, string> = { guarantytrust: 'gtbank', firstcity: 'fcmb', unitedbankforafrica: 'uba' };

export function BankLogo({ name, className = 'size-8' }: { name: string | null; className?: string }) {
  const key = (name ?? '').toLowerCase().replace(/[^a-z]/g, '');
  const other = Object.keys(OTHER_NAMES).find((start) => key.startsWith(start));
  const logo = other ? OTHER_NAMES[other] : LOGOS.find((id) => key.startsWith(id));
  const box = `${className} shrink-0 rounded-lg border border-line`;
  if (logo) return <img src={`/banks/${logo}.png`} alt="" className={`${box} bg-white object-contain`} />;
  return <span aria-hidden className={`${box} grid place-items-center bg-card text-brand`}><Landmark className="size-1/2" /></span>;
}
