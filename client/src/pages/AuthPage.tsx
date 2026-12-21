import { ArrowRight, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { isStrongPassword } from '../../../shared/password';
import { ApiError } from '../api';
import { useLogin } from '../auth';
import { useConfig } from '../data';
import { Field } from '../components/Field';
import { MirrorCursor } from '../components/MirrorCursor';
import { MirrorLogo } from '../components/MirrorLogo';
import { PasswordStrength } from '../components/PasswordStrength';
import { Showcase } from '../components/Showcase';
import { ThemeToggle } from '../components/ThemeToggle';
import { Button } from '../components/ui/button';

type Errors = { email?: string; password?: string; confirm?: string };

function validate(mode: 'signup' | 'login', email: string, password: string, confirm: string): Errors {
  const errors: Errors = {};
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'Enter a valid email address';
  if (mode === 'login') {
    if (!password) errors.password = 'Enter your password';
    return errors;
  }
  if (!isStrongPassword(password)) errors.password = 'Your password still needs the unticked items below';
  else if (confirm !== password) errors.confirm = 'The passwords do not match';
  return errors;
}

export function AuthPage({ mode }: { mode: 'signup' | 'login' }) {
  const signup = mode === 'signup';
  const [errors, setErrors] = useState<Errors>({});
  const [password, setPassword] = useState('');
  const submit = useLogin(signup ? '/auth/register' : '/auth/login');
  const demo = useLogin('/auth/demo');
  const config = useConfig();
  const busy = submit.isPending || demo.isPending;

  const clearError = (name: string) => setErrors((before) => ({ ...before, [name]: undefined }));

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '');
    const found = validate(mode, value('email'), value('password'), value('confirm'));
    setErrors(found);
    demo.reset();
    submit.reset();
    if (Object.keys(found).length === 0) submit.mutate({ email: value('email'), password: value('password') });
  }

  const failure = submit.error ?? demo.error;
  const field = failure instanceof ApiError && (failure.code === 'EMAIL_TAKEN' ? 'email' : failure.field);
  const errorFor = (name: 'email' | 'password') => errors[name] ?? (field === name ? failure?.message : undefined);
  const general = failure && field !== 'email' && field !== 'password' ? failure.message : undefined;

  return (
    <div className="flex min-h-dvh flex-wrap lg:h-dvh lg:flex-nowrap">
      <title>{signup ? 'Sign up · Mirror' : 'Log in · Mirror'}</title>
      <MirrorCursor />
      <section className="order-2 flex flex-[1_1_520px] flex-col gap-8 border-line bg-panel px-6 py-10 sm:px-16 lg:order-1 lg:overflow-y-auto lg:border-r">
        <MirrorLogo className="max-lg:!hidden" />
        <Showcase />
        <p className="mt-auto flex items-center gap-2 text-[13px] text-mute">
          <ShieldCheck size={16} aria-hidden className="shrink-0" />
          Bank connections by Mono
        </p>
      </section>

      <main className="relative order-1 flex flex-[1_1_440px] flex-col items-center justify-center-safe gap-10 px-6 py-10 sm:px-16 sm:py-12 lg:order-2 lg:overflow-y-auto">
        <div className="absolute top-6 right-6"><ThemeToggle /></div>
        <MirrorLogo className="self-start lg:!hidden" />
        <form noValidate onSubmit={onSubmit} onChange={(event) => clearError((event.target as Element).getAttribute('name') ?? '')} className="flex w-full max-w-[400px] flex-col gap-5">
          <div>
            <h2 className="text-3xl">{signup ? 'Create your account' : 'Log in'}</h2>
            <p className="mt-2 text-[15px] text-soft">{signup ? 'It takes about a minute.' : 'Welcome back.'}</p>
          </div>
          <Field label="Email" icon={Mail} name="email" type="email" placeholder="you@example.com" autoComplete="email" error={errorFor('email')} />
          <Field
            label="Password"
            icon={Lock}
            name="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            hint={signup && <PasswordStrength password={password} />}
            placeholder={signup ? 'Make it a strong one' : 'Your password'}
            autoComplete={signup ? 'new-password' : 'current-password'}
            error={errorFor('password')}
          />
          {signup && (
            <Field label="Confirm password" icon={Lock} name="confirm" type="password" placeholder="Type it again" autoComplete="new-password" error={errors.confirm} />
          )}
          {general && <p role="alert" className="text-sm text-danger">{general}</p>}
          <Button size="lg" disabled={busy}>
            {submit.isPending ? 'One moment…' : signup ? 'Create account' : 'Log in'}
            <ArrowRight aria-hidden />
          </Button>
          {config.data?.demoMode && (
            <>
              <div className="flex items-center gap-3 text-[13px] text-mute before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
                or
              </div>
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={busy}
                onClick={() => {
                  setErrors({});
                  submit.reset();
                  demo.mutate(undefined);
                }}
              >
                <Sparkles aria-hidden className="text-brand" />
                {demo.isPending ? 'One moment…' : 'Use demo account'}
              </Button>
            </>
          )}
          <p className="text-center text-sm text-soft">
            {signup ? 'Already have an account? ' : 'New to Mirror? '}
            <Link to={signup ? '/login' : '/signup'} className="text-brand underline hover:text-brand-bright">
              {signup ? 'Log in' : 'Sign up'}
            </Link>
          </p>
        </form>
      </main>
    </div>
  );
}
