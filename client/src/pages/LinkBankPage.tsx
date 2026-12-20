import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Landmark, Search, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api';
import { ME, useMe } from '../auth';
import { OnboardingLayout } from '../components/OnboardingLayout';
import { Button } from '../components/ui/button';
import { useAccounts } from '../data';
import { naira } from '../money';
import { useMonoLink } from '../useMonoLink';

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

export function LinkBankPage() {
  const { data: user } = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const banks = useAccounts();
  const mono = useMonoLink();
  const finish = useMutation({
    mutationFn: async (path: '/practice/generate' | '/me/onboarding/complete') => {
      await api('POST', path, {});
      await queryClient.invalidateQueries();
      await queryClient.refetchQueries({ queryKey: ME });
    },
    onSuccess: () => navigate('/'),
  });

  const accounts = banks.data?.accounts ?? [];
  const linked = accounts.length > 0;

  return (
    <OnboardingLayout
      step={2}
      title="Link your banks"
      aside={
        <>
          <h2 className="font-sans text-xs font-normal tracking-[0.06em] text-mute uppercase">Total balance</h2>
          <p className="font-display text-[44px] leading-none font-semibold tracking-[-0.03em]">{naira(banks.data?.totalBalanceKobo ?? 0)}</p>
          {banks.isError ? (
            <p role="alert" className="text-sm text-danger">{banks.error.message}</p>
          ) : (
            <p className="text-sm text-soft">
              {linked ? `Across ${accounts.length} linked ${accounts.length === 1 ? 'account' : 'accounts'}` : 'No banks linked yet'}
            </p>
          )}
          {linked ? (
            <ul className="flex flex-col gap-2.5">
              {accounts.map((account) => (
                <li key={account.id} className="flex items-center justify-between gap-4 rounded-[14px] border border-line bg-card px-4 py-3.5">
                  <span className="flex flex-col gap-1">
                    <span className="font-semibold">{account.institutionName}</span>
                    <span className="text-xs text-mute">••{account.last4}{account.source === 'PRACTICE' && ' · Practice'}</span>
                  </span>
                  <span className="font-display text-lg font-semibold">{account.balanceKobo === null ? '–' : naira(account.balanceKobo)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-[14px] border border-dashed border-edge p-5 text-center text-sm text-mute">Banks you link show up here.</p>
          )}
        </>
      }
    >
      {user?.onboardingStep !== 'DONE' && (
        <Link to="/onboarding/profile" className="flex items-center gap-2 self-start text-sm text-soft hover:text-paper"><ArrowLeft size={16} aria-hidden />Back</Link>
      )}
      <div>
        <h1 className="text-4xl">Link your banks</h1>
        <p className="mt-2.5 leading-normal text-soft">
          Mirror gets read-only access through Mono. Pick a bank, log in inside Mono's window, and your balance and transactions
          come in by themselves. Link as many as you like.
        </p>
      </div>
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
              className={`h-auto flex-col items-start gap-2 rounded-[14px] p-4 ${isLinked ? 'border-lime dark:border-lime' : ''}`}
            >
              <Landmark aria-hidden className="text-lime" />
              <span className="font-semibold">{name}</span>
              <span className={`text-xs font-normal ${isLinked ? 'text-lime' : 'text-mute'}`}>{isLinked ? '✓ Linked' : 'Connect'}</span>
            </Button>
          );
        })}
      </div>
      <Button size="lg" disabled={!mono.enabled || mono.busy} onClick={() => mono.open()}>
        <Search aria-hidden />Search all banks with Mono
      </Button>
      <p role="status" className="text-sm text-lime empty:hidden">{mono.message}</p>
      {mono.error && <p role="alert" className="text-sm text-danger">{mono.error}</p>}
      <div className="rounded-[14px] border border-dashed border-lime/25 bg-card px-4 py-3.5 text-sm leading-relaxed text-soft">
        {mono.enabled ? (
          <>
            <strong className="text-paper">Sandbox:</strong> no real bank details needed. Pick a bank, choose <code>Success</code>, then{' '}
            <code>Available</code>, then the naira account. If Mono asks for a login, use <code>user_good</code> / <code>123456</code>.
          </>
        ) : (
          'Bank linking is not configured. You can explore Mirror with practice data: two made-up banks and six months of spending.'
        )}
      </div>
      {finish.isError && <p role="alert" className="text-sm text-danger">{finish.error.message}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {linked ? <span /> : (
          <Button variant="outline" size="lg" disabled={finish.isPending} onClick={() => finish.mutate('/practice/generate')}>
            <Sparkles aria-hidden className="text-lime" />Use practice data
          </Button>
        )}
        <Button variant={linked ? 'default' : 'ghost'} size="lg" disabled={finish.isPending} onClick={() => finish.mutate('/me/onboarding/complete')}>
          {linked ? 'Continue to Mirror' : 'Skip for now'}<ArrowRight aria-hidden />
        </Button>
      </div>
    </OnboardingLayout>
  );
}
