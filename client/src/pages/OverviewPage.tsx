import { ArrowRight, Landmark } from 'lucide-react';
import { Link } from 'react-router';
import { useMe } from '../auth';
import { CATEGORY_STYLE } from '../categories';
import { BankLogo } from '../components/BankLogo';
import { ErrorNote } from '../components/ErrorNote';
import { FilterBar } from '../components/FilterBar';
import { InOutChart } from '../components/InOutChart';
import { SpendCards } from '../components/SpendCards';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import { useAccounts, useSummary, type Account } from '../data';
import { lastSixMonths, timeAgo } from '../dates';
import { naira } from '../money';
import { useFilters, type Filters } from '../useFilters';

const card = 'rounded-2xl border border-line bg-card';
const heading = 'font-sans text-[17px] font-semibold tracking-normal';

function Balances({ accounts, total, selected }: { accounts: Account[]; total: number; selected?: Account }) {
  return (
    <section aria-label="Balances" className="grid gap-3 sm:gap-4 sm:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]">
      <div className="rounded-2xl bg-lime p-5.5 text-on-lime">
        <p className="text-xs font-semibold tracking-[0.06em] uppercase">{selected ? `${selected.institutionName} balance` : 'Total balance'}</p>
        <p className="mt-2.5 font-display text-4xl font-semibold tracking-[-0.02em]">{naira(selected ? (selected.balanceKobo ?? 0) : total)}</p>
        <p className="mt-1.5 text-[13px]">
          {selected ? `Account ••${selected.last4}` : `Across ${accounts.length} linked ${accounts.length === 1 ? 'account' : 'accounts'}`}
        </p>
      </div>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 max-sm:scroll-px-4 sm:contents">
        {accounts.map((account) => (
          <Link key={account.id} to={`/accounts/${account.id}`} className={`${card} p-5.5 hover:border-mute max-sm:min-w-[82%] max-sm:flex-1 max-sm:snap-start`}>
            <span className="flex items-center gap-2.5 text-xs text-mute">
              <BankLogo name={account.institutionName} />
              <span className="min-w-0 flex-1 truncate tracking-[0.06em] uppercase">{account.institutionName}</span>
              {account.source === 'PRACTICE' ? (
                <Badge variant="outline" className="text-soft">Practice</Badge>
              ) : (
                account.lastSyncedAt && <span className="shrink-0">{timeAgo(account.lastSyncedAt)}</span>
              )}
            </span>
            <span className="mt-3 block font-display text-3xl font-semibold tracking-[-0.02em]">{account.balanceKobo === null ? '–' : naira(account.balanceKobo)}</span>
            <span className="mt-1.5 flex items-center justify-between gap-3 text-[13px] text-soft">
              {[account.type, `••${account.last4}`].filter(Boolean).join(' ')}
              <span className="flex items-center gap-1.5">Transactions <ArrowRight size={14} aria-hidden /></span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function MoneyInOut({ account }: { account: string }) {
  const summary = useSummary({ ...lastSixMonths(), groupBy: 'month', account });
  return (
    <section className={`${card} flex flex-col gap-4 p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={heading}>Money in vs out</h2>
        <span className="flex gap-3.5 text-[13px] text-soft">
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-bar" />In</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-bar/35" />Out</span>
        </span>
      </div>
      {summary.isError ? <ErrorNote error={summary.error} retry={summary.refetch} /> : summary.data ? <InOutChart series={summary.data.series} /> : <Skeleton className="h-[280px]" />}
    </section>
  );
}

function WhereItWent({ filters, account }: { filters: Filters; account: string }) {
  const summary = useSummary({ ...filters.range, groupBy: 'month', account });
  const unsorted = summary.data?.byCategory.find((c) => c.category === 'other')?.txCount ?? 0;
  return (
    <>
      <section className={`${card} flex flex-col gap-3.5 p-6`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className={heading}>Where it went · {filters.title}</h2>
          <Link to={`/categories${filters.search}`} className="shrink-0 text-[13px] text-brand hover:text-brand-bright">View all</Link>
        </div>
        {summary.isError && <ErrorNote error={summary.error} retry={summary.refetch} />}
        {summary.isPending && <Skeleton className="h-[280px]" />}
        {summary.data?.byCategory.length === 0 && <p className="py-10 text-center text-sm text-mute">No spending in this period.</p>}
        {summary.data?.byCategory.slice(0, 6).map(({ category, spentKobo, share }) => {
          const { label, colour } = CATEGORY_STYLE[category];
          const percent = Math.round(share * 100);
          return (
            <div key={category} className="flex flex-col gap-1.5 text-sm">
              <div className="flex justify-between gap-3">
                <span className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: colour }} />{label}</span>
                <span><span className="mr-2.5 text-soft">{percent || '<1'}%</span>{naira(spentKobo)}</span>
              </div>
              <div className="h-1.5 rounded-full bg-line" aria-hidden="true">
                <div className="h-full rounded-full transition-[width] duration-500" style={{ background: colour, width: `${share * 100}%` }} />
              </div>
            </div>
          );
        })}
      </section>
      {unsorted > 0 && (
        <Link to={`/categories${filters.search}`} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brand/25 bg-card px-5.5 py-4.5 hover:border-brand/60 lg:col-span-2">
          <span className="text-[15px]">
            <strong className="text-brand">{unsorted} {unsorted === 1 ? 'transaction' : 'transactions'}</strong> landed in Other. Help Mirror sort {unsorted === 1 ? 'it' : 'them'}.
          </span>
          <span className="flex items-center gap-1.5 text-sm font-medium text-brand">Review now <ArrowRight size={15} aria-hidden /></span>
        </Link>
      )}
    </>
  );
}

export function OverviewPage() {
  const { data: user } = useMe();
  const banks = useAccounts();
  const filters = useFilters();
  const accounts = banks.data?.accounts ?? [];
  const selected = accounts.find((account) => account.id === filters.account);
  const account = selected?.id ?? 'all';

  return (
    <>
      <title>Overview · Mirror</title>
      <header className="flex flex-wrap items-end justify-between gap-4 min-[900px]:sticky min-[900px]:top-0 min-[900px]:z-10 min-[900px]:-ml-10 min-[900px]:-mr-16 min-[900px]:-mt-8 min-[900px]:border-b min-[900px]:border-line min-[900px]:bg-ink/70 min-[900px]:pl-10 min-[900px]:pr-16 min-[900px]:pt-8 min-[900px]:pb-4 min-[900px]:backdrop-blur-xl min-[900px]:backdrop-saturate-150">
        <div>
          <h1 className="text-[32px]">Overview</h1>
          <p className="mt-1 text-[15px] text-soft">Hi {user?.firstName}, here's where your money went.</p>
        </div>
        {accounts.length > 0 && <FilterBar filters={{ ...filters, account }} accounts={accounts} periods={false} />}
      </header>
      {banks.isPending && <Skeleton className="h-36" />}
      {banks.isError && <ErrorNote error={banks.error} retry={banks.refetch} />}
      {banks.data && accounts.length === 0 && (
        <section className={`${card} flex flex-col items-center gap-4 px-6 py-16 text-center`}>
          <span className="grid size-14 place-items-center rounded-2xl bg-lime/10 text-brand"><Landmark aria-hidden /></span>
          <h2 className="text-2xl">Nothing to mirror yet</h2>
          <p className="max-w-sm text-soft">Link a bank or use practice data, and your balances and spending will show up here.</p>
          <Button asChild size="lg"><Link to="/link-bank">Link a bank<ArrowRight aria-hidden /></Link></Button>
        </section>
      )}
      {banks.data && accounts.length > 0 && (
        <>
          <Balances accounts={accounts} total={banks.data.totalBalanceKobo} selected={selected} />
          <SpendCards account={account} selected={filters.period} onSelect={filters.setPeriod} />
          <div className="grid gap-4 lg:grid-cols-2">
            <MoneyInOut account={account} />
            <WhereItWent filters={filters} account={account} />
          </div>
        </>
      )}
    </>
  );
}
