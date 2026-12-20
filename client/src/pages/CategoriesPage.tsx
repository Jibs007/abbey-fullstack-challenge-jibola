import { useId, useState } from 'react';
import { Link } from 'react-router';
import { CATEGORY_STYLE } from '../categories';
import { choicesFor, useCorrection } from '../components/CategoryPicker';
import { ErrorNote } from '../components/ErrorNote';
import { FilterBar } from '../components/FilterBar';
import { NoBanks } from '../components/NoBanks';
import { Button } from '../components/ui/button';
import { Checkbox } from '../components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Skeleton } from '../components/ui/skeleton';
import { useAccounts, useSummary, useTransactions, type Summary, type Transaction } from '../data';
import { dayHeading, lagosDay } from '../dates';
import { naira } from '../money';
import { useFilters, type Filters } from '../useFilters';

const card = 'flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:p-6.5';
const heading = 'font-sans text-[17px] font-semibold tracking-normal';

function ByCategory({ rows, account, search }: { rows: Summary['byCategory']; account: string; search: string }) {
  const linkTo = (category: string) => {
    const params = new URLSearchParams(search);
    params.delete('account');
    params.set('category', category);
    params.set('type', 'DEBIT');
    return `/accounts/${account}?${params}`;
  };
  return (
    <section className={`${card} border-line`}>
      <h2 className={heading}>By category</h2>
      {rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-mute">No spending in this period.</p>
      ) : (
        <>
          <div aria-hidden className="flex h-3.5 gap-1 overflow-hidden rounded-full">
            {rows.map(({ category, spentKobo }) => (
              <span key={category} style={{ flex: spentKobo, background: CATEGORY_STYLE[category].colour }} />
            ))}
          </div>
          <ul>
            {rows.map(({ category, spentKobo, txCount, share }) => (
              <li key={category} className="border-t border-line">
                <Link to={linkTo(category)} className="-mx-2 flex items-center gap-3.5 rounded-lg px-2 py-3 hover:bg-line/50">
                  <span className="size-3 shrink-0 rounded" style={{ background: CATEGORY_STYLE[category].colour }} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-medium">{CATEGORY_STYLE[category].label}</span>
                    <span className="text-[13px] text-mute">{txCount} {txCount === 1 ? 'transaction' : 'transactions'}</span>
                  </span>
                  <span className="text-sm text-soft">{Math.round(share * 100) || '<1'}%</span>
                  <span className="min-w-24 text-right font-display text-[17px] font-semibold">{naira(spentKobo)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

type Sorted = { tx: Transaction; category: string; always: boolean };

function UnsortedRow({ tx, sorted, onSorted }: { tx: Transaction; sorted?: Sorted; onSorted: (sorted: Sorted) => void }) {
  const [always, setAlways] = useState(false);
  const correction = useCorrection(({ category, applyToSimilar }) => onSorted({ tx, category, always: applyToSimilar }));
  const id = useId();

  const save = (category: string, applyToSimilar: boolean) =>
    correction.mutate(
      { id: tx.id, category, applyToSimilar },
      { onError: () => setAlways(sorted?.always ?? false) },
    );

  return (
    <li className={`flex flex-col gap-2.5 rounded-xl border p-4 ${sorted ? 'border-brand/40 bg-brand/5' : 'border-line bg-ink'}`}>
      <div className="flex justify-between gap-3">
        <span className="text-sm font-medium wrap-anywhere">{tx.narration}</span>
        <span className="shrink-0 font-display text-[15px] font-semibold">{tx.type === 'CREDIT' && '+'}{naira(tx.amountKobo)}</span>
      </div>
      <p className="text-xs text-mute">{[tx.bankLink?.institutionName, dayHeading(lagosDay(tx.date))].filter(Boolean).join(' · ')}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <Select value={sorted?.category ?? ''} disabled={correction.isPending} onValueChange={(category) => save(category, always)}>
          <SelectTrigger aria-label={`Category for ${tx.narration}`} className="min-w-44"><SelectValue placeholder="Choose category…" /></SelectTrigger>
          <SelectContent position="popper" className="max-h-72">
            {choicesFor(tx.type).map((category) => <SelectItem key={category} value={category}>{CATEGORY_STYLE[category].label}</SelectItem>)}
          </SelectContent>
        </Select>
        {tx.canApplyToSimilar && (
          <span className="flex items-center gap-2 text-[13px] text-soft">
            <Checkbox
              id={id}
              checked={always}
              disabled={correction.isPending || sorted?.always}
              onCheckedChange={(checked) => {
                setAlways(checked === true);
                if (checked === true && sorted) save(sorted.category, true);
              }}
            />
            <label htmlFor={id}>Always for this narration</label>
          </span>
        )}
        {sorted && <span className="text-[13px] font-medium text-brand">✓ Moved to {CATEGORY_STYLE[sorted.category].label}</span>}
      </div>
    </li>
  );
}

function NeedsHelp({ account, range }: { account: string; range: Filters['range'] }) {
  const [done, setDone] = useState<Sorted[]>([]);
  const list = useTransactions({ ...range, account, category: 'other' });
  if (list.isPending) return <Skeleton className="h-96" />;
  if (list.isError && !list.data) return <ErrorNote error={list.error} retry={list.refetch} />;

  const loaded = list.data.pages.flatMap((page) => page.items);
  const waiting = loaded.filter((tx) => !done.some((item) => item.tx.id === tx.id));
  const left = list.data.pages[0].total - (loaded.length - waiting.length);
  const rows = [...waiting, ...done.map((item) => item.tx)].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  return (
    <section className={`${card} border-brand/30`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={heading}>Needs your help</h2>
        <span role="status" className="rounded-full bg-brand/10 px-2.5 py-1 text-[13px] font-semibold text-brand">{left ? `${left} left` : 'All sorted'}</span>
      </div>
      {rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-mute">Nothing to sort. Mirror understood everything this period.</p>
      ) : (
        <>
          <p className="text-sm leading-relaxed text-soft">
            Mirror couldn't tell what these were, so they're in Other. Pick a category and we'll move them. Tick "always" first and
            Mirror will remember it for that narration.
          </p>
          <ul className="flex flex-col gap-3">
            {rows.map((tx) => (
              <UnsortedRow
                key={tx.id}
                tx={tx}
                sorted={done.find((item) => item.tx.id === tx.id)}
                onSorted={(sorted) => setDone((before) => [...before.filter((item) => item.tx.id !== tx.id), sorted])}
              />
            ))}
          </ul>
          {list.hasNextPage && (
            <Button variant="outline" className="self-center" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
              {list.isFetchingNextPage ? 'Loading…' : 'Load more'}
            </Button>
          )}
        </>
      )}
    </section>
  );
}

export function CategoriesPage() {
  const banks = useAccounts();
  const filters = useFilters();
  const accounts = banks.data?.accounts ?? [];
  const selected = accounts.find((item) => item.id === filters.account);
  const account = selected?.id ?? 'all';
  const summary = useSummary({ ...filters.range, groupBy: 'month', account });

  return (
    <>
      <title>Categories · Mirror</title>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px]">Where your money went</h1>
          <p className="mt-1 text-[15px] text-soft">
            {[filters.title, selected?.institutionName ?? 'all accounts', summary.data && `${naira(summary.data.totals.spentKobo)} spent`].filter(Boolean).join(' · ')}
          </p>
        </div>
        {accounts.length > 0 && <FilterBar filters={{ ...filters, account }} accounts={accounts} />}
      </header>
      {banks.isPending && <Skeleton className="h-96" />}
      {banks.isError && <ErrorNote error={banks.error} retry={banks.refetch} />}
      {banks.data && accounts.length === 0 && <NoBanks>Link a bank to see where your money goes.</NoBanks>}
      {accounts.length > 0 && (
        <div className="grid items-start gap-5 xl:grid-cols-2">
          {summary.isPending && <Skeleton className="h-96" />}
          {summary.isError && <ErrorNote error={summary.error} retry={summary.refetch} />}
          {summary.data && <ByCategory rows={summary.data.byCategory} account={account} search={filters.search} />}
          <NeedsHelp key={JSON.stringify([account, filters.range])} account={account} range={filters.range} />
        </div>
      )}
    </>
  );
}
