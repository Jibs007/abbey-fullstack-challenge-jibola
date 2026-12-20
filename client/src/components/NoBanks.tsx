import { Link } from 'react-router';
import { Button } from './ui/button';

export function NoBanks({ children }: { children: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-line bg-card px-6 py-14 text-center">
      <p className="text-soft">{children}</p>
      <Button asChild><Link to="/link-bank">Link a bank</Link></Button>
    </div>
  );
}
