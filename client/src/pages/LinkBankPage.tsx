import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api';
import { ME } from '../auth';
import { BankPicker } from '../components/BankPicker';
import { LinkedAccounts } from '../components/LinkedAccounts';
import { OnboardingLayout } from '../components/OnboardingLayout';
import { Button } from '../components/ui/button';
import { useAccounts } from '../data';

const INTRO =
  "Mirror gets read-only access through Mono. Pick a bank, log in inside Mono's window, and your balance and transactions come in by themselves. Link as many as you like.";

function useFinish() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (path: '/practice/generate' | '/me/onboarding/complete') => {
      await api('POST', path, {});
      await queryClient.invalidateQueries();
      await queryClient.refetchQueries({ queryKey: ME });
    },
    onSuccess: () => navigate('/'),
  });
}

export function OnboardingBankPage() {
  const banks = useAccounts();
  const finish = useFinish();
  const accounts = banks.data?.accounts ?? [];
  const linked = accounts.length > 0;
  return (
    <OnboardingLayout step={2} title="Link your banks" aside={<LinkedAccounts banks={banks} />}>
      <Link to="/onboarding/profile" className="flex items-center gap-2 self-start text-sm text-soft hover:text-paper"><ArrowLeft size={16} aria-hidden />Back</Link>
      <div>
        <h1 className="text-4xl">Link your banks</h1>
        <p className="mt-2.5 leading-normal text-soft">{INTRO}</p>
      </div>
      <BankPicker accounts={accounts} />
      {finish.isError && <p role="alert" className="text-sm text-danger">{finish.error.message}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {linked ? <span /> : (
          <Button variant="outline" size="lg" disabled={finish.isPending} onClick={() => finish.mutate('/practice/generate')}>
            <Sparkles aria-hidden className="text-brand" />Use practice data
          </Button>
        )}
        <Button variant={linked ? 'default' : 'ghost'} size="lg" disabled={finish.isPending} onClick={() => finish.mutate('/me/onboarding/complete')}>
          {linked ? 'Continue to Mirror' : 'Skip for now'}<ArrowRight aria-hidden />
        </Button>
      </div>
    </OnboardingLayout>
  );
}

export function AddBankPage() {
  const banks = useAccounts();
  const finish = useFinish();
  const accounts = banks.data?.accounts ?? [];
  return (
    <>
      <title>Link a bank · Mirror</title>
      <header>
        <h1 className="text-[32px]">Link a bank</h1>
        <p className="mt-1 max-w-2xl text-[15px] text-soft">{INTRO}</p>
      </header>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="flex flex-col gap-5 rounded-2xl border border-line bg-card/50 p-5 sm:p-6">
          <BankPicker accounts={accounts} />
          {banks.data && accounts.length === 0 && (
            <Button variant="outline" size="lg" className="self-start" disabled={finish.isPending} onClick={() => finish.mutate('/practice/generate')}>
              <Sparkles aria-hidden className="text-brand" />Use practice data
            </Button>
          )}
          {finish.isError && <p role="alert" className="text-sm text-danger">{finish.error.message}</p>}
        </section>
        <aside className="flex flex-col gap-4 rounded-2xl border border-line bg-panel p-6">
          <LinkedAccounts banks={banks} linkTo={(id) => `/accounts/${id}`} />
        </aside>
      </div>
    </>
  );
}
