import { CalendarRange } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { Account } from '../data';
import { lagosToday } from '../dates';
import { PERIODS, type Filters } from '../useFilters';
import { Field } from './Field';
import { Button } from './ui/button';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

export function CustomRange({ filters }: { filters: Filters }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const from = String(form.get('from'));
    const to = String(form.get('to'));
    if (!from || !to) return setError('Choose both dates');
    if (from > to) return setError('The start must come before the end');
    setError('');
    filters.setCustom({ from, to });
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" aria-pressed={!!filters.custom} className="h-11 rounded-xl aria-pressed:border-brand aria-pressed:text-brand">
          <CalendarRange aria-hidden /><span className="max-sm:sr-only">{filters.custom ? filters.title : 'Custom range'}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="rounded-xl">
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <Field label="From" name="from" type="date" max={lagosToday()} defaultValue={filters.custom?.from} />
          <Field label="To" name="to" type="date" defaultValue={filters.custom?.to ?? lagosToday()} error={error} />
          <Button>Apply</Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

export function PeriodFilter({ filters }: { filters: Filters }) {
  return (
    <>
      <div role="group" aria-label="Period" className="flex gap-1 rounded-xl border border-line bg-card p-1 max-sm:order-last max-sm:w-full">
        {PERIODS.map(({ id, label }) => (
          <Button
            key={id}
            size="sm"
            className="max-sm:flex-1"
            variant={filters.period === id ? 'default' : 'ghost'}
            aria-pressed={filters.period === id}
            onClick={() => filters.setPeriod(id)}
          >
            {label}
          </Button>
        ))}
      </div>
      <CustomRange filters={filters} />
    </>
  );
}

export function FilterBar({ filters, accounts, periods = true }: { filters: Filters; accounts: Account[]; periods?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3 max-sm:w-full">
      <Select value={filters.account} onValueChange={filters.setAccount}>
        <SelectTrigger aria-label="Account" className="min-w-44 data-[size=default]:h-11 max-sm:flex-1"><SelectValue /></SelectTrigger>
        <SelectContent position="popper">
          <SelectItem value="all">All accounts</SelectItem>
          {accounts.map((account) => (
            <SelectItem key={account.id} value={account.id}>{account.institutionName} ••{account.last4}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {periods ? <PeriodFilter filters={filters} /> : <CustomRange filters={filters} />}
    </div>
  );
}
