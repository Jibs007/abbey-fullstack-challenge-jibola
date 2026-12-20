import { Check, ChevronRight, LogOut } from 'lucide-react';
import type { ReactNode } from 'react';
import { useLogout } from '../auth';
import { MirrorLogo } from './MirrorLogo';
import { ThemeToggle } from './ThemeToggle';
import { Button } from './ui/button';

const STEPS = ['Account', 'Profile', 'Link bank', "You're in"];

type Props = { step: 1 | 2; title: string; children: ReactNode; aside: ReactNode };

export function OnboardingLayout({ step, title, children, aside }: Props) {
  const logout = useLogout();
  return (
    <div className="flex min-h-dvh flex-col">
      <title>{`${title} · Mirror`}</title>
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-6 py-4 sm:px-10">
        <MirrorLogo size={30} showWordmark={false} />
        <ol className="flex flex-wrap items-center gap-2 text-[15px] max-sm:order-last max-sm:w-full max-sm:text-sm">
          {STEPS.map((name, i) => (
            <li
              key={name}
              aria-current={i === step ? 'step' : undefined}
              className={`flex items-center gap-2 ${i === step ? 'font-semibold' : i > step ? 'text-mute' : ''}`}
            >
              {i > 0 && <ChevronRight size={15} aria-hidden className="text-mute" />}
              {i < step && <><Check size={15} aria-hidden className="text-brand" /><span className="sr-only">Done:</span></>}
              {name}
            </li>
          ))}
        </ol>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" disabled={logout.isPending} onClick={() => logout.mutate()}>
            <LogOut aria-hidden /> Log out
          </Button>
          <ThemeToggle />
        </div>
      </header>
      <div className="h-[3px] bg-line" aria-hidden="true">
        <div className="h-full bg-bar" style={{ width: step === 1 ? '40%' : '70%' }} />
      </div>
      <div className="flex flex-1 flex-wrap">
        <main className="flex flex-[999_1_560px] justify-center px-6 py-10 sm:px-16 sm:py-12">
          <div className="flex w-full max-w-[600px] flex-col gap-6">{children}</div>
        </main>
        <aside className="flex flex-[1_1_360px] flex-col gap-5 border-line bg-panel px-6 py-10 sm:px-12 sm:py-12 lg:border-l">{aside}</aside>
      </div>
    </div>
  );
}
