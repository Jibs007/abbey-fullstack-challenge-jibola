import { Check, Circle } from 'lucide-react';
import { PASSWORD_RULES } from '../../../shared/password';

const LEVELS = [
  { label: 'Too weak', colour: 'bg-danger' },
  { label: 'Too weak', colour: 'bg-danger' },
  { label: 'Getting there', colour: 'bg-(--cat-food)' },
  { label: 'Almost there', colour: 'bg-(--cat-food)' },
  { label: 'Strong password', colour: 'bg-bar' },
];

export function PasswordStrength({ password }: { password: string }) {
  const score = PASSWORD_RULES.filter((rule) => rule.test(password)).length;
  const level = LEVELS[score];
  return (
    <div className="flex flex-col gap-2.5 text-[13px]">
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {PASSWORD_RULES.map((rule, i) => (
          <span key={rule.label} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i < score ? level.colour : 'bg-line'}`} />
        ))}
      </div>
      <p aria-live="polite" className="text-soft">{password ? level.label : 'Your password needs:'}</p>
      <ul className="grid gap-x-4 gap-y-1.5 min-[420px]:grid-cols-2">
        {PASSWORD_RULES.map((rule) => {
          const met = rule.test(password);
          const Icon = met ? Check : Circle;
          return (
            <li key={rule.label} className={`flex items-center gap-2 transition-colors ${met ? 'text-brand' : 'text-mute'}`}>
              <Icon size={14} strokeWidth={met ? 3 : 2} aria-hidden className="shrink-0" />
              {rule.label}
              <span className="sr-only">{met ? '(done)' : '(still needed)'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
