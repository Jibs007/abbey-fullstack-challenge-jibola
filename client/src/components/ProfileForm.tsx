import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Phone, User as UserIcon } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { profileSchema, STATES } from '../../../shared/profile';
import { api, ApiError } from '../api';
import { ME, useMe, type User } from '../auth';
import { Field, SelectField } from './Field';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';

const formatDate = (typed: string) =>
  typed.replace(/\D/g, '').slice(0, 8).replace(/^(\d{2})(\d)/, '$1/$2').replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');
const toIso = (date: string) => date.split('/').reverse().join('-');
const fromIso = (date: string) => date.split('-').reverse().join('/');

export function ProfileForm({ submit, onSaved, askConsent = true }: { submit: ReactNode; onSaved: () => void; askConsent?: boolean }) {
  const { data: user } = useMe();
  const queryClient = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [born, setBorn] = useState(user?.dateOfBirth ? fromIso(user.dateOfBirth) : '');

  const clearError = (name: string) => setErrors((before) => ({ ...before, [name]: undefined }));

  const save = useMutation({
    mutationFn: (profile: unknown) => api<{ user: User }>('PATCH', '/me/profile', profile),
    onSuccess: (res) => {
      queryClient.setQueryData(ME, res.user);
      onSaved();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.field) setErrors({ [err.field]: err.message });
    },
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const result = profileSchema.safeParse({ ...form, dateOfBirth: toIso(born), consent: askConsent ? form.consent === 'on' : true });
    if (result.success) {
      setErrors({});
      save.mutate(result.data);
      return;
    }
    const found: Record<string, string> = {};
    for (const issue of result.error.issues) found[String(issue.path[0])] ??= issue.message;
    setErrors(found);
  }

  const general = save.error && !(save.error instanceof ApiError && save.error.field) ? save.error.message : undefined;

  return (
    <form noValidate onSubmit={onSubmit} onChange={(event) => clearError((event.target as Element).getAttribute('name') ?? '')} className="flex flex-col gap-5">
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Field label="First name" name="firstName" icon={UserIcon} autoComplete="given-name" defaultValue={user?.firstName ?? ''} error={errors.firstName} />
        <Field label="Last name" name="lastName" icon={UserIcon} autoComplete="family-name" defaultValue={user?.lastName ?? ''} error={errors.lastName} />
      </div>
      <Field label="Phone number" name="phone" type="tel" icon={Phone} placeholder="+234 801 234 5678" autoComplete="tel" defaultValue={user?.phone ?? ''} error={errors.phone} />
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Field
          label="Date of birth"
          name="dateOfBirth"
          icon={Calendar}
          inputMode="numeric"
          placeholder="DD/MM/YYYY"
          autoComplete="off"
          value={born}
          onChange={(event) => setBorn(formatDate(event.target.value))}
          error={errors.dateOfBirth}
        />
        <SelectField label="State of residence" name="stateOfResidence" placeholder="Choose a state" options={STATES} defaultValue={user?.stateOfResidence ?? undefined} error={errors.stateOfResidence} />
      </div>
      {askConsent && (
        <div className="flex flex-col gap-2 text-sm">
          <div className="flex items-start gap-3">
            <Checkbox id="consent" name="consent" className="mt-0.5" defaultChecked={user?.onboardingStep !== 'PROFILE'} aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'consent-error' : undefined} />
            <label htmlFor="consent" className="leading-normal text-soft">
              I agree that Mirror can read my linked accounts' balances and transactions. I can unlink any bank at any time.
            </label>
          </div>
          {errors.consent && <p id="consent-error" className="text-danger">{errors.consent}</p>}
        </div>
      )}
      {general && <p role="alert" className="text-sm text-danger">{general}</p>}
      <Button size="lg" disabled={save.isPending}>{save.isPending ? 'Saving…' : submit}</Button>
    </form>
  );
}
