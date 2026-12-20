import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { isStrongPassword } from '../../../shared/password';
import { api, ApiError } from '../api';
import { useLogin } from '../auth';
import { Field } from '../components/Field';
import { MirrorCursor } from '../components/MirrorCursor';
import { MirrorLogo } from '../components/MirrorLogo';
import { PasswordStrength } from '../components/PasswordStrength';
import { Showcase } from '../components/Showcase';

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
  const config = useQuery({
    queryKey: ['config'],
    queryFn: () => api<{ demoMode: boolean }>('GET', '/config'),
  });
  const busy = submit.isPending || demo.isPending;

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

  // Server errors about one field go under that field, the rest go above the button.
  const failure = submit.error ?? demo.error;
  const field = failure instanceof ApiError && (failure.code === 'EMAIL_TAKEN' ? 'email' : failure.field);
  const errorFor = (name: 'email' | 'password') => errors[name] ?? (field === name ? failure?.message : undefined);
  const general = failure && field !== 'email' && field !== 'password' ? failure.message : undefined;

  return (
    <div className="flex min-h-dvh flex-wrap">
      <title>{signup ? 'Sign up · Mirror' : 'Log in · Mirror'}</title>
      <MirrorCursor />
      <section className="order-2 flex flex-[1_1_520px] flex-col gap-10 border-line bg-panel px-6 py-10 sm:px-16 sm:py-12 lg:order-1 lg:border-r">
        <MirrorLogo className="max-lg:!hidden" />
        <Showcase />
        <p className="mt-auto flex items-center gap-2 text-[13px] text-mute">
          <ShieldCheck size={16} aria-hidden className="shrink-0" />
          Bank connections by Mono. Mirror never sees your bank password.
        </p>
      </section>

      <main className="order-1 flex flex-[1_1_440px] flex-col items-center justify-center gap-10 px-6 py-10 sm:px-16 sm:py-12 lg:order-2">
        <MirrorLogo className="self-start lg:!hidden" />
        <form noValidate onSubmit={onSubmit} className="flex w-full max-w-[400px] flex-col gap-5">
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
          <button disabled={busy} className="flex items-center justify-center gap-2 rounded-xl bg-lime p-[15px] text-[15px] font-semibold text-ink hover:bg-lime-bright disabled:opacity-60">
            {submit.isPending ? 'One moment…' : signup ? 'Create account' : 'Log in'}
            <ArrowRight size={18} aria-hidden />
          </button>
          {config.data?.demoMode && (
            <>
              <div className="flex items-center gap-3 text-[13px] text-mute before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
                or
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setErrors({});
                  submit.reset();
                  demo.mutate(undefined);
                }}
                className="flex items-center justify-center gap-2 rounded-xl border border-edge p-3.5 text-[15px] font-medium hover:border-mute disabled:opacity-60"
              >
                <Sparkles size={17} aria-hidden className="text-lime" />
                {demo.isPending ? 'One moment…' : 'Use demo account'}
              </button>
            </>
          )}
          <p className="text-center text-sm text-soft">
            {signup ? 'Already have an account? ' : 'New to Mirror? '}
            <Link to={signup ? '/login' : '/signup'} className="text-lime underline hover:text-lime-bright">
              {signup ? 'Log in' : 'Sign up'}
            </Link>
          </p>
        </form>
      </main>
    </div>
  );
}
