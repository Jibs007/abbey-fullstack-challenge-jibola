import { LayoutDashboard, LogOut, Plus, ReceiptText, Tags, Users } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';
import { useLogout, useMe } from '../auth';
import { useAccounts } from '../data';
import { compactNaira } from '../money';
import { BankLogo } from './BankLogo';
import { MirrorLogo } from './MirrorLogo';
import { ThemeToggle } from './ThemeToggle';
import { Button } from './ui/button';

const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/accounts/all', label: 'Transactions', icon: ReceiptText },
  { to: '/categories', label: 'Categories', icon: Tags },
  { to: '/partners', label: 'Money partner', icon: Users },
];

function UserChip() {
  const { data: user } = useMe();
  const logout = useLogout();
  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`;
  return (
    <div className="flex items-center gap-2.5 rounded-xl bg-card p-3">
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-edge text-sm font-semibold">{initials}</span>
      <span className="flex min-w-0 flex-1 flex-col text-sm">
        <span className="truncate font-medium">{user?.name}</span>
        <span className="truncate text-xs text-mute">{user?.email}</span>
      </span>
      <Button variant="ghost" size="icon" aria-label="Log out" title="Log out" disabled={logout.isPending} onClick={() => logout.mutate()}>
        <LogOut aria-hidden />
      </Button>
    </div>
  );
}

export function AppLayout() {
  const accounts = useAccounts();
  return (
    <div className="relative min-h-dvh min-[900px]:flex">
      <nav
        aria-label="Main"
        className="flex flex-col gap-5 border-line p-4 max-[900px]:border-b min-[900px]:sticky min-[900px]:top-0 min-[900px]:h-dvh min-[900px]:w-64 min-[900px]:shrink-0 min-[900px]:gap-7 min-[900px]:overflow-y-auto min-[900px]:border-r min-[900px]:py-6"
      >
        <Link to="/" aria-label="Mirror, go to overview" className="self-start px-2"><MirrorLogo size={28} /></Link>
        <div className="grid grid-cols-2 gap-1 min-[900px]:grid-cols-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[15px] font-medium text-soft hover:bg-card hover:text-paper aria-[current=page]:bg-lime aria-[current=page]:text-on-lime"
            >
              <Icon size={18} aria-hidden />{label}
            </NavLink>
          ))}
        </div>
        <div className="flex flex-col gap-1.5">
          <p className="px-3 pb-1 text-xs tracking-[0.06em] text-mute uppercase max-[900px]:hidden">Linked banks</p>
          {accounts.data?.accounts.map((account) => (
            <NavLink
              key={account.id}
              to={`/accounts/${account.id}`}
              className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-sm hover:bg-card aria-[current=page]:bg-card max-[900px]:hidden"
            >
              <BankLogo name={account.institutionName} className="size-7" />
              <span className="min-w-0 flex-1 truncate">
                {account.institutionName}
                {account.source === 'PRACTICE' && <span className="block text-xs text-mute">Practice</span>}
              </span>
              <span className="text-soft">{account.balanceKobo === null ? '–' : compactNaira(account.balanceKobo)}</span>
            </NavLink>
          ))}
          <Link to="/link-bank" className="flex items-center gap-2 rounded-[10px] px-3 py-2.5 text-sm font-medium text-brand hover:bg-card">
            <Plus size={16} aria-hidden />Link a bank
          </Link>
        </div>
        <div className="min-[900px]:mt-auto"><UserChip /></div>
      </nav>
      <div className="absolute top-4 right-4 sm:right-10"><ThemeToggle /></div>
      <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 py-8 sm:px-10"><Outlet /></main>
    </div>
  );
}
