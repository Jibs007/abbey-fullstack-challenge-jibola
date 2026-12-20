import type { LucideIcon } from 'lucide-react';
import { useId, type ComponentProps, type ReactNode } from 'react';

type Props = ComponentProps<'input'> & { label: string; error?: string; icon?: LucideIcon; hint?: ReactNode };

export function Field({ label, error, icon: Icon, hint, ...input }: Props) {
  const id = useId();
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="flex flex-col gap-2 text-sm">
      <label htmlFor={id} className="font-medium">{label}</label>
      <div className="relative">
        {Icon && <Icon size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-4 z-10 -translate-y-1/2 text-mute" />}
        <input
          id={id}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={`w-full rounded-xl border border-edge bg-ink py-3.5 pr-4 text-[15px] placeholder:text-mute aria-invalid:border-danger ${Icon ? 'pl-11' : 'pl-4'}`}
          {...input}
        />
      </div>
      {error && <p id={`${id}-error`} className="text-danger">{error}</p>}
      {hint && <div id={`${id}-hint`}>{hint}</div>}
    </div>
  );
}
