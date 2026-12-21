import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router';
import { OnboardingLayout } from '../components/OnboardingLayout';
import { ProfileForm } from '../components/ProfileForm';

export function ProfilePage() {
  const navigate = useNavigate();
  return (
    <OnboardingLayout
      step={1}
      title="Your profile"
      aside={
        <>
          <h2 className="font-sans text-xs font-normal tracking-[0.06em] text-mute uppercase">What we keep, and what we don't</h2>
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-5">
            <p className="font-semibold">We store</p>
            <p className="text-sm leading-relaxed text-soft">
              Your name, phone, date of birth and state. For each bank you link: a Mono account ID, the last 4 digits of the
              account number, your balance and your transactions.
            </p>
          </div>
          <div className="flex flex-col gap-3 rounded-2xl border border-brand/25 bg-card p-5">
            <p className="flex items-center gap-2 font-semibold text-brand"><ShieldCheck size={18} aria-hidden />We never ask for</p>
            <p className="text-sm leading-relaxed text-soft">
              Your BVN, NIN, card details or bank password. You log in to your bank inside Mono's secure window, not on Mirror.
            </p>
          </div>
        </>
      }
    >
      <div>
        <h1 className="text-4xl">Tell us a bit about you</h1>
        <p className="mt-2.5 leading-normal text-soft">
          We use your name and email to open the bank connection with Mono, and your date of birth to check you're 18 or older.
        </p>
      </div>
      <ProfileForm submit={<>Continue<ArrowRight aria-hidden /></>} onSaved={() => navigate('/onboarding/bank')} />
    </OnboardingLayout>
  );
}
