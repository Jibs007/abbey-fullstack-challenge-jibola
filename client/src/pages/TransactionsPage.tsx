import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, RefreshCw, Search, Unlink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { api } from '../api';
import { CATEGORY_IDS, CATEGORY_STYLE } from '../categories';
import { CategoryPicker } from '../components/CategoryPicker';
import { BankLogo } from '../components/BankLogo';
import { ConfirmButton } from '../components/ConfirmButton';
import { ErrorNote } from '../components/ErrorNote';
import { NoBanks } from '../components/NoBanks';
import { CustomRange } from '../components/FilterBar';
import { SpendCards } from '../components/SpendCards';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Skeleton } from '../components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { useAccounts, useTransactions, type Account, type Transaction } from '../data';
import { dayHeading, lagosDay, lagosTime, timeAgo } from '../dates';
import { naira } from '../money';
import { useFilters, type Filters } from '../useFilters';

function BankActions({ account }: { account: Account }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const sync = useMutation({
    mutationFn: () => api<{ imported: number; dataStatus: string }>('POST', `/mono/${account.id}/sync`),
    onSuccess: ({ imported, dataStatus }) => {
      void queryClient.invalidateQueries();
      toast.success(
        dataStatus === 'PROCESSING'
          ? 'Your bank is still preparing your data. Try again in a minute.'
          : imported
            ? `${imported} new ${imported === 1 ? 'transaction' : 'transactions'} added`
            : 'Already up to date',
      );
    },
    onError: (error) => toast.error(error.message),
  });
  const unlink = useMutation({
    mutationFn: () => api<void>('DELETE', `/accounts/${account.id}`),
    onSuccess: () => {
      navigate('/accounts/all');
      toast.success(`${account.institutionName} unlinked`);
      return queryClient.invalidateQueries();
    },
    onError: (error) => toast.error(error.message),
  });
  return (
    <div className="flex flex-wrap gap-2.5">
      {account.source === 'MONO' && (
        <Button variant="outline" disabled={sync.isPending} onClick={() => sync.mutate()}>
          <RefreshCw aria-hidden className={sync.isPending ? 'animate-spin' : ''} />{sync.isPending ? 'Syncing…' : 'Sync now'}
        </Button>
      )}
      <ConfirmButton
        title={`Unlink ${account.institutionName}?`}
        description="This removes the account and all its transactions from Mirror. Your bank account itself is not affected."
        confirm="Unlink"
        disabled={unlink.isPending}
        onConfirm={() => unlink.mutate()}
      >
        <Unlink aria-hidden />Unlink bank
      </ConfirmButton>
    </div>
  );
}

function SearchBox({ filters }: { filters: Filters }) {
  const [text, setText] = useState(filters.q);
  const { q, setQ } = filters;
  useEffect(() => {
    if (text.trim() === q) return;
    const timer = setTimeout(() => setQ(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text, q, setQ]);
  useEffect(() => setText((current) => (current.trim() === q ? current : q)), [q]);
  return (
    <div className="relative min-w-56 flex-1 max-sm:basis-full">
      <Search size={17} aria-hidden className="pointer-events-none absolute top-1/2 left-4 z-10 -translate-y-1/2 text-mute" />
      <Input type="search" aria-label="Search transactions" placeholder="Search, e.g. Bolt" maxLength={100} value={text} onChange={(event) => setText(event.target.value)} className="h-11 pl-11" />
    </div>
  );
}

function DayTable({ day, items, showBank }: { day: string; items: Transaction[]; showBank: boolean }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="font-sans text-sm font-semibold tracking-normal text-soft">{dayHeading(day)}</h2>
      <div className="overflow-hidden rounded-[14px] border border-line bg-card">
        <Table className="table-fixed">
          <TableHeader>
            <TableRow className="border-line bg-panel hover:bg-panel">
              <TableHead className="pl-4.5 text-xs tracking-[0.06em] text-mute uppercase">Description</TableHead>
              <TableHead className="w-44 text-xs tracking-[0.06em] text-mute uppercase max-sm:hidden">Category</TableHead>
              <TableHead className="w-20 text-xs tracking-[0.06em] text-mute uppercase max-sm:hidden">Time</TableHead>
              <TableHead className="w-28 pr-4.5 text-right text-xs tracking-[0.06em] text-mute uppercase sm:w-36">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((tx) => (
              <TableRow key={tx.id} className="border-line hover:bg-line/40">
                <TableCell className="py-3.5 pl-4.5 font-medium whitespace-normal">
                  <span className="break-words">{tx.narration}</span>
                  {showBank && tx.bankLink && <span className="block text-xs font-normal text-mute">{tx.bankLink.institutionName}</span>}
                  <span className="mt-2 block sm:hidden"><CategoryPicker tx={tx} /></span>
                </TableCell>
                <TableCell className="max-sm:hidden"><CategoryPicker tx={tx} /></TableCell>
                <TableCell className="text-mute max-sm:hidden">{lagosTime(tx.date)}</TableCell>
                <TableCell className={`pr-4.5 text-right ${tx.type === 'CREDIT' ? 'font-medium text-brand' : ''}`}>
                  {tx.type === 'CREDIT' ? '+' : '−'}{naira(tx.amountKobo)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}

function TransactionList({ account, filters }: { account: string; filters: Filters }) {
  const list = useTransactions({
    ...filters.range,
    account,
    ...(filters.type && { type: filters.type }),
    ...(filters.category && { category: filters.category }),
    ...(filters.q && { q: filters.q }),
  });
  if (list.isPending) return <Skeleton className="h-96" />;
  if (list.isError && !list.data) return <ErrorNote error={list.error} retry={list.refetch} />;

  const items = list.data.pages.flatMap((page) => page.items);
  const total = list.data.pages[0].total;
  const days = new Map<string, Transaction[]>();
  for (const tx of items) {
    const day = lagosDay(tx.date);
    days.set(day, [...(days.get(day) ?? []), tx]);
  }
  if (items.length === 0) {
    const filtered = filters.q || filters.type || filters.category;
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-line bg-card px-6 py-14 text-center">
        <p className="text-soft">{filtered ? 'Nothing matches these filters.' : 'No transactions in this period.'}</p>
        {filtered ? (
          <Button variant="outline" onClick={filters.clear}>Clear filters</Button>
        ) : (
          filters.period !== 'year' && <Button variant="outline" onClick={() => filters.setPeriod('year')}>Show this year</Button>
        )}
      </div>
    );
  }
  return (
    <>
      {[...days].map(([day, rows]) => <DayTable key={day} day={day} items={rows} showBank={account === 'all'} />)}
      <div className="flex flex-col items-center gap-3 text-sm text-mute">
        <p role="status">Showing {items.length} of {total}</p>
        {list.isFetchNextPageError && <p role="alert" className="text-danger">{list.error?.message}</p>}
        {list.hasNextPage && (
          <Button variant="outline" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
            {list.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </Button>
        )}
      </div>
    </>
  );
}

export function TransactionsPage() {
  const id = useParams().id ?? 'all';
  const banks = useAccounts();
  const filters = useFilters();
  if (banks.isPending) return <Skeleton className="h-96" />;
  if (banks.isError) return <ErrorNote error={banks.error} retry={banks.refetch} />;

  const { accounts, totalBalanceKobo } = banks.data;
  const account = accounts.find((a) => a.id === id);
  if (id !== 'all' && !account) return <Navigate to="/accounts/all" replace />;

  const balance = account ? account.balanceKobo : totalBalanceKobo;
  return (
    <>
      <title>Transactions · Mirror</title>
      <Link to="/" className="flex items-center gap-2 self-start text-sm text-soft hover:text-paper"><ArrowLeft size={16} aria-hidden />Overview</Link>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 font-sans text-[15px] font-semibold tracking-normal">
            {account && <BankLogo name={account.institutionName} />}
            {account ? `${account.institutionName} transactions` : 'All transactions'}
          </h1>
          <p className="mt-1 font-display text-4xl sm:text-[44px] leading-tight font-semibold tracking-[-0.02em]">{balance === null ? '–' : naira(balance)}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-mute">
            {account ? `${[account.type, `••${account.last4}`].filter(Boolean).join(' ')}` : `${accounts.length} linked ${accounts.length === 1 ? 'account' : 'accounts'}`}
            {account?.source === 'PRACTICE' && <Badge variant="outline" className="text-soft">Practice</Badge>}
            {account?.source === 'MONO' && account.lastSyncedAt && ` · synced ${timeAgo(account.lastSyncedAt)}`}
          </p>
        </div>
        {account && <BankActions account={account} />}
      </header>
      {accounts.length === 0 ? (
        <NoBanks>Link a bank to see your transactions.</NoBanks>
      ) : (
        <>
          <SpendCards account={id} selected={filters.period} onSelect={filters.setPeriod} />
          <div role="search" className="flex flex-wrap items-center gap-2.5">
            <SearchBox key={id} filters={filters} />
            <Select value={filters.type || 'all'} onValueChange={filters.setType}>
              <SelectTrigger aria-label="Type" className="data-[size=default]:h-11 max-sm:flex-1"><SelectValue /></SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="all">In & out</SelectItem>
                <SelectItem value="CREDIT">Money in</SelectItem>
                <SelectItem value="DEBIT">Money out</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.category || 'all'} onValueChange={filters.setCategory}>
              <SelectTrigger aria-label="Category" className="data-[size=default]:h-11 max-sm:flex-1"><SelectValue /></SelectTrigger>
              <SelectContent position="popper" className="max-h-72">
                <SelectItem value="all">All categories</SelectItem>
                {CATEGORY_IDS.map((category) => <SelectItem key={category} value={category}>{CATEGORY_STYLE[category].label}</SelectItem>)}
              </SelectContent>
            </Select>
            <CustomRange filters={filters} />
          </div>
          <TransactionList account={id} filters={filters} />
        </>
      )}
    </>
  );
}
