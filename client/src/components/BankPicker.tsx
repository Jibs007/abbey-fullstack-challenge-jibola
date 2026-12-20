import { Search } from 'lucide-react';
import type { Account } from '../data';
import { useMonoLink } from '../useMonoLink';
import { BankLogo } from './BankLogo';
import { Button } from './ui/button';

const BANKS = [
  { name: 'GTBank', id: '5f2d08be60b92e2888287702', auth_method: 'internet_banking' },
  { name: 'Access Bank', id: '5f2d08bf60b92e2888287703', auth_method: 'internet_banking' },
  { name: 'Zenith Bank', id: '5f2d08c060b92e288828770b', auth_method: 'mobile_banking' },
  { name: 'Sterling Bank', id: '5f5a530b0221b6559aadf14b', auth_method: 'mobile_banking' },
  { name: 'FCMB', id: '5f2d08c060b92e2888287708', auth_method: 'mobile_banking' },
  { name: 'Kuda', id: '5f2d08bf60b92e2888287704', auth_method: 'internet_banking' },
  { name: 'Fidelity', id: '5f2d08c060b92e288828770c', auth_method: 'internet_banking' },
  { name: 'Stanbic IBTC', id: '5f2d08c060b92e2888287706', auth_method: 'internet_banking' },
];

export function BankPicker({ accounts }: { accounts: Account[] }) {
  const mono = useMonoLink();
  return (
    <>
      <h2 className="font-sans text-xs font-normal tracking-[0.06em] text-mute uppercase">Popular banks</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {BANKS.map(({ name, ...institution }) => {
          const isLinked = accounts.some((a) => a.source === 'MONO' && a.institutionName?.toLowerCase().startsWith(name.toLowerCase()));
          return (
            <Button
              key={name}
              variant="outline"
              disabled={!mono.enabled || mono.busy}
              onClick={() => mono.open(institution)}
              className={`h-auto flex-col items-start gap-2 rounded-[14px] p-4 ${isLinked ? 'border-brand dark:border-brand' : ''}`}
            >
              <BankLogo name={name} className="size-10" />
              <span className="font-semibold">{name}</span>
              <span className={`text-xs font-normal ${isLinked ? 'text-brand' : 'text-mute'}`}>{isLinked ? '✓ Linked' : 'Connect'}</span>
            </Button>
          );
        })}
      </div>
      <Button size="lg" disabled={!mono.enabled || mono.busy} onClick={() => mono.open()}>
        <Search aria-hidden />Search all banks with Mono
      </Button>
      <p role="status" className="text-sm text-brand empty:hidden">{mono.message}</p>
      {mono.error && <p role="alert" className="text-sm text-danger">{mono.error}</p>}
      <div className="flex flex-col gap-2 rounded-[14px] border border-dashed border-brand/25 bg-card px-4 py-3.5 text-sm leading-relaxed text-soft">
        {mono.enabled ? (
          <>
            <p><strong className="text-paper">Naira accounts only.</strong> If Mono lists dollar or pound accounts, pick the one marked <code>NGN</code>.</p>
            <p>
              <strong className="text-paper">Sandbox:</strong> no real bank details needed. Pick a bank, choose <code>Success</code>, then{' '}
              <code>Available</code>. If Mono asks for a login, use <code>user_good</code> / <code>123456</code>.
            </p>
          </>
        ) : (
          <p>Bank linking is not configured. You can explore Mirror with practice data: two made-up banks and six months of spending.</p>
        )}
      </div>
    </>
  );
}
