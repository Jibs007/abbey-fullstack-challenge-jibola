import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Lock, Mail, UserMinus } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { api } from '../api';
import { CATEGORY_STYLE } from '../categories';
import { ConfirmButton } from '../components/ConfirmButton';
import { ErrorNote } from '../components/ErrorNote';
import { Field } from '../components/Field';
import { Button } from '../components/ui/button';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Skeleton } from '../components/ui/skeleton';
import { useCompare, usePartners, type Comparison, type Partner } from '../data';
import { lagosDay, shortDate, timeAgo } from '../dates';
import { naira } from '../money';

const card = 'rounded-2xl border border-line bg-card';
const heading = 'font-sans text-base font-semibold tracking-normal';

type Change = { method: 'POST' | 'PATCH' | 'DELETE'; path: string; body?: unknown; done: string };

function useChange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ method, path, body }: Change) => api<void>(method, `/partners/${path}`, body),
    onSuccess: (_, { done }) => {
      toast.success(done);
      return queryClient.invalidateQueries({ queryKey: ['partners'] });
    },
  });
}

const showError = { onError: (error: Error) => toast.error(error.message) };

function InviteForm() {
  const invite = useChange();
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get('email'));
    invite.mutate({ method: 'POST', path: 'invite', body: { email }, done: 'Invite sent' }, { onSuccess: () => form.reset() });
  }
  return (
    <form onSubmit={onSubmit} className={`${card} flex flex-col gap-4 p-5.5`}>
      <h2 className={heading}>Invite a partner</h2>
      <Field
        label="Their Mirror email"
        name="email"
        type="email"
        icon={Mail}
        placeholder="name@example.com"
        required
        error={invite.error?.message}
        hint={<span className="text-[13px] text-mute">They'll see your invite on this page when they log in.</span>}
      />
      <Button size="lg" disabled={invite.isPending}>{invite.isPending ? 'Sending…' : 'Send invite'}</Button>
    </form>
  );
}

function Invites({ incoming, outgoing }: { incoming: Partner[]; outgoing: { partnershipId: string; user: { email: string } }[] }) {
  const change = useChange();
  return (
    <section className={`${card} flex flex-col gap-3 p-5.5`}>
      <h2 className={heading}>Invites for you</h2>
      {incoming.length === 0 && <p className="text-sm text-mute">No invites right now.</p>}
      <ul className="flex flex-col gap-3 empty:hidden">
        {incoming.map(({ partnershipId, user, invitedAt }) => {
          const name = user.name ?? user.email;
          return (
            <li key={partnershipId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-ink p-3.5">
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate font-medium">{name}</span>
                <span className="truncate text-xs text-mute">{user.email} · {timeAgo(invitedAt)}</span>
              </span>
              <span className="flex gap-2">
                <Button size="sm" aria-label={`Accept ${name}`} disabled={change.isPending} onClick={() => change.mutate({ method: 'POST', path: `${partnershipId}/accept`, done: `You and ${name} are now partners` }, showError)}>
                  Accept
                </Button>
                <Button size="sm" variant="outline" aria-label={`Decline ${name}`} disabled={change.isPending} onClick={() => change.mutate({ method: 'DELETE', path: partnershipId, done: 'Invite declined' }, showError)}>
                  Decline
                </Button>
              </span>
            </li>
          );
        })}
      </ul>
      {outgoing.map(({ partnershipId, user }) => (
        <p key={partnershipId} className="flex flex-wrap items-center gap-x-2 text-[13px] text-mute">
          <span className="wrap-anywhere">Sent by you: {user.email} · pending</span>
          <Button size="sm" variant="link" className="h-auto p-0 text-[13px] text-brand" aria-label={`Cancel invite to ${user.email}`} disabled={change.isPending} onClick={() => change.mutate({ method: 'DELETE', path: partnershipId, done: 'Invite cancelled' }, showError)}>
            Cancel
          </Button>
        </p>
      ))}
    </section>
  );
}

function Stat({ label, children, highlight }: { label: string; children: string; highlight?: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-ink p-3.5 sm:p-4">
      <h3 className="truncate text-xs tracking-[0.06em] text-mute uppercase">{label}</h3>
      <p className={`mt-2 font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] ${highlight ? 'text-brand' : ''}`}>{children}</p>
    </div>
  );
}

const saved = (percent: number | null) => (percent === null ? '–' : `${percent}%`);

function MirroredBars({ me, partner, name }: Pick<Comparison, 'me' | 'partner'> & { name: string }) {
  const mine = new Map(me.byCategory.map((c) => [c.category, c.percent]));
  const theirs = new Map(partner.byCategory.map((c) => [c.category, c.percent]));
  const categories = [...new Set([...mine.keys(), ...theirs.keys()])];
  if (categories.length === 0) return <p className="py-8 text-center text-sm text-mute">Neither of you has spent anything in this period.</p>;

  const widest = Math.max(...mine.values(), ...theirs.values(), 1);
  const columns = 'grid grid-cols-[minmax(0,1fr)_104px_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_140px_minmax(0,1fr)] sm:gap-3';
  const bar = (category: string, percent: number, side: string) => (
    <span className="flex min-w-0 flex-1" aria-hidden>
      <span className={`h-3 rounded transition-[width] duration-500 ${side}`} style={{ background: CATEGORY_STYLE[category].colour, width: `${(percent / widest) * 100}%` }} />
    </span>
  );
  return (
    <div role="table" aria-label="Share of spending">
      <div role="row" className={`${columns} pb-2 text-xs tracking-[0.06em] text-mute uppercase`}>
        <span role="columnheader" className="text-right">You</span>
        <span role="columnheader" className="text-center">Share of spending</span>
        <span role="columnheader" className="truncate">{name}</span>
      </div>
      {categories.map((category) => (
        <div role="row" key={category} className={`${columns} py-2`}>
          <span role="cell" className="flex items-center gap-2.5">
            <span className="w-9 shrink-0 text-[13px] text-soft">{mine.get(category) ?? 0}%</span>
            {bar(category, mine.get(category) ?? 0, 'ml-auto')}
          </span>
          <span role="rowheader" className="text-center text-sm font-medium">{CATEGORY_STYLE[category].label}</span>
          <span role="cell" className="flex items-center gap-2.5">
            {bar(category, theirs.get(category) ?? 0, 'opacity-55')}
            <span className="w-9 shrink-0 text-right text-[13px] text-soft">{theirs.get(category) ?? 0}%</span>
          </span>
        </div>
      ))}
    </div>
  );
}

function PartnerCard({ partner: { partnershipId, user, myShare, since } }: { partner: Partner }) {
  const [period, setPeriod] = useState<'month' | 'year'>('month');
  const comparison = useCompare(user.id, period);
  const change = useChange();
  const shareId = useId();
  const fullName = user.name ?? user.email;
  const name = fullName.split(' ')[0];
  const initials = fullName.split(' ').slice(0, 2).map((word) => word[0]).join('').toUpperCase();

  return (
    <section aria-label={`You and ${fullName}`} className={`${card} flex flex-col gap-5 p-5 sm:p-6.5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-edge font-semibold">{initials}</span>
          <div className="min-w-0">
            <h2 className={`${heading} wrap-anywhere`}>You and {fullName}</h2>
            {since && <p className="text-[13px] text-mute">Partners since {shortDate(lagosDay(since))}</p>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div role="group" aria-label="Period" className="flex gap-1 rounded-xl border border-line bg-ink p-1">
            {(['month', 'year'] as const).map((id) => (
              <Button key={id} size="sm" variant={period === id ? 'default' : 'ghost'} aria-pressed={period === id} onClick={() => setPeriod(id)}>
                {id === 'month' ? 'This month' : 'This year'}
              </Button>
            ))}
          </div>
          <ConfirmButton
            title={`Remove ${fullName}?`}
            description="You will both stop seeing each other's totals straight away. You can invite them again later."
            confirm="Remove"
            disabled={change.isPending}
            onConfirm={() => change.mutate({ method: 'DELETE', path: partnershipId, done: `${name} removed` }, showError)}
          >
            <UserMinus aria-hidden />Remove partner
          </ConfirmButton>
        </div>
      </div>
      {comparison.isPending && <Skeleton className="h-96" />}
      {comparison.isError && <ErrorNote error={comparison.error} retry={comparison.refetch} />}
      {comparison.data && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-3.5 xl:grid-cols-4">
            <Stat label="You spent">{naira(comparison.data.me.totals!.spentKobo)}</Stat>
            <Stat label={`${name} spent`}>{comparison.data.partner.totals ? naira(comparison.data.partner.totals.spentKobo) : 'Private'}</Stat>
            <Stat label="You saved" highlight>{saved(comparison.data.me.savedPercent)}</Stat>
            <Stat label={`${name} saved`} highlight>{saved(comparison.data.partner.savedPercent)}</Stat>
          </div>
          <MirroredBars me={comparison.data.me} partner={comparison.data.partner} name={name} />
        </>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Label htmlFor={shareId}>What {name} sees of yours</Label>
        <Select
          value={myShare}
          disabled={change.isPending}
          onValueChange={(share) => change.mutate({ method: 'PATCH', path: partnershipId, body: { share }, done: share === 'TOTALS' ? `${name} can now see your amounts` : `${name} now sees percentages only` }, showError)}
        >
          <SelectTrigger id={shareId} className="min-w-52"><SelectValue /></SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="PERCENTAGES">Percentages only</SelectItem>
            <SelectItem value="TOTALS">Percentages and amounts</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <p className="flex items-center gap-2.5 rounded-xl border border-dashed border-edge bg-ink px-4 py-3.5 text-[13px] leading-relaxed text-soft">
        <Lock size={16} aria-hidden className="shrink-0 text-brand" />
        Totals and percentages only. {name} can't see your transactions, banks or balances, and you can't see theirs.
      </p>
    </section>
  );
}

export function PartnersPage() {
  const partners = usePartners();
  return (
    <>
      <title>Money partner · Mirror</title>
      <header>
        <h1 className="text-[32px]">Money partner</h1>
        <p className="mt-1 max-w-2xl text-[15px] leading-normal text-soft">
          Compare habits with someone you trust. You both have to agree, either of you can stop at any time, and neither of you ever
          sees the other's transactions.
        </p>
      </header>
      {partners.isPending && <Skeleton className="h-96" />}
      {partners.isError && <ErrorNote error={partners.error} retry={partners.refetch} />}
      {partners.data && (
        <>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <InviteForm />
            <Invites incoming={partners.data.incoming} outgoing={partners.data.outgoing} />
          </div>
          {partners.data.accepted.map((partner) => <PartnerCard key={partner.partnershipId} partner={partner} />)}
          {partners.data.accepted.length === 0 && (
            <p className={`${card} px-6 py-12 text-center text-soft`}>No partner yet. Once someone accepts, your comparison shows up here.</p>
          )}
        </>
      )}
    </>
  );
}
