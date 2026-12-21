import { useMutation } from '@tanstack/react-query';
import { Lock, LogOut, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { isStrongPassword } from '../../../shared/password';
import { api, ApiError } from '../api';
import { useLogout, useMe } from '../auth';
import { Field } from '../components/Field';
import { PasswordStrength } from '../components/PasswordStrength';
import { ProfileForm } from '../components/ProfileForm';
import { Button } from '../components/ui/button';

const card = 'flex flex-col gap-5 rounded-2xl border border-line bg-card p-5.5 sm:p-6.5';
const heading = 'font-sans text-base font-semibold tracking-normal';

function PasswordForm() {
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const change = useMutation({
    mutationFn: (body: { currentPassword: string; newPassword: string }) => api<void>('POST', '/auth/password', body),
    onError: (err) => {
      if (err instanceof ApiError && err.field) setErrors({ [err.field]: err.message });
    },
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const found: Record<string, string> = {};
    if (!values.currentPassword) found.currentPassword = 'Enter your current password';
    if (!isStrongPassword(password)) found.newPassword = 'Use 8+ characters with upper and lower case, a number and a symbol';
    if (values.confirm !== password) found.confirm = "The passwords don't match";
    setErrors(found);
    if (Object.keys(found).length) return;
    change.mutate(
      { currentPassword: values.currentPassword, newPassword: password },
      {
        onSuccess: () => {
          toast.success('Password changed. Other devices have been logged out.');
          form.reset();
          setPassword('');
        },
      },
    );
  }

  const general = change.error && !(change.error instanceof ApiError && change.error.field) ? change.error.message : undefined;

  return (
    <form noValidate onSubmit={onSubmit} onChange={(event) => setErrors((before) => ({ ...before, [(event.target as Element).getAttribute('name') ?? '']: undefined }))} className="flex flex-col gap-5">
      <Field label="Current password" icon={Lock} name="currentPassword" type="password" autoComplete="current-password" error={errors.currentPassword} />
      <Field
        label="New password"
        icon={Lock}
        name="newPassword"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        hint={<PasswordStrength password={password} />}
        error={errors.newPassword}
      />
      <Field label="Confirm new password" icon={Lock} name="confirm" type="password" autoComplete="new-password" error={errors.confirm} />
      {general && <p role="alert" className="text-sm text-danger">{general}</p>}
      <Button size="lg" disabled={change.isPending}>{change.isPending ? 'Changing…' : 'Change password'}</Button>
    </form>
  );
}

export function SettingsPage() {
  const { data: user } = useMe();
  const logout = useLogout();
  return (
    <>
      <title>Settings · Mirror</title>
      <header>
        <h1 className="text-[32px]">Settings</h1>
        <p className="mt-1 text-[15px] text-soft">Your details, your password and your session.</p>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className={card}>
          <div>
            <h2 className={heading}>Your details</h2>
            <p className="mt-1.5 flex items-center gap-2 text-sm text-soft"><Mail size={15} aria-hidden />{user?.email}</p>
          </div>
          <ProfileForm askConsent={false} submit="Save changes" onSaved={() => toast.success('Details saved')} />
        </section>
        <div className="flex flex-col gap-4">
          <section className={card}>
            <h2 className={heading}>Change password</h2>
            <PasswordForm />
          </section>
          <section className={`${card} sm:flex-row sm:items-center sm:justify-between`}>
            <div>
              <h2 className={heading}>Log out</h2>
              <p className="mt-1.5 text-sm text-soft">End your session on this device.</p>
            </div>
            <Button variant="outline" disabled={logout.isPending} onClick={() => logout.mutate()}><LogOut aria-hidden />Log out</Button>
          </section>
        </div>
      </div>
    </>
  );
}
