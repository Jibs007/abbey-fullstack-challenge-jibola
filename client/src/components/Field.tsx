import { Eye, EyeOff, type LucideIcon } from 'lucide-react';
import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

type Shared = { label: string; error?: string; hint?: ReactNode };

function useField({ error, hint }: Shared) {
  const id = useId();
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
  return { id, control: { id, 'aria-invalid': !!error, 'aria-describedby': describedBy } };
}

function Shell({ id, label, error, hint, children }: Shared & { id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 text-sm">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p id={`${id}-error`} className="text-danger">{error}</p>}
      {hint && <div id={`${id}-hint`}>{hint}</div>}
    </div>
  );
}

export function Field({ label, error, hint, icon: Icon, type, ...input }: Shared & ComponentProps<'input'> & { icon?: LucideIcon }) {
  const { id, control } = useField({ label, error, hint });
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  return (
    <Shell {...{ id, label, error, hint }}>
      <div className="relative">
        {Icon && <Icon size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-4 z-10 -translate-y-1/2 text-mute" />}
        <Input
          {...control}
          type={isPassword && visible ? 'text' : type}
          className={`${Icon ? 'pl-11' : ''} ${isPassword ? 'pr-12 [&::-ms-reveal]:hidden' : ''}`}
          {...input}
        />
        {isPassword && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            onClick={() => setVisible(!visible)}
            className="absolute top-1/2 right-1.5 -translate-y-1/2 text-mute"
          >
            {visible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
          </Button>
        )}
      </div>
    </Shell>
  );
}

type SelectFieldProps = Shared & { name: string; placeholder: string; options: readonly string[]; defaultValue?: string };

export function SelectField({ label, error, hint, name, placeholder, options, defaultValue }: SelectFieldProps) {
  const { id, control } = useField({ label, error, hint });
  return (
    <Shell {...{ id, label, error, hint }}>
      <Select name={name} defaultValue={defaultValue}>
        <SelectTrigger {...control} className="w-full"><SelectValue placeholder={placeholder} /></SelectTrigger>
        <SelectContent position="popper" className="max-h-72">
          {options.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
        </SelectContent>
      </Select>
    </Shell>
  );
}
