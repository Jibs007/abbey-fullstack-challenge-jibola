import { LayoutDashboard, LogOut, Plus, ReceiptText, Settings, Tags, Users } from 'lucide-react';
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

function LogoutButton() {
  const logout = useLogout();
  return (
    <Button variant="ghost" size="icon" aria-label="Log out" title="Log out" disabled={logout.isPending} onClick={() => logout.mutate()}>
      <LogOut aria-hidden />
    </Button>
  );
}

function UserChip() {
  const { data: user } = useMe();
  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`;
  return (
    <div className="mt-auto flex items-center gap-1 rounded-xl bg-card p-1.5">
      <NavLink to="/settings" title="Settings" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1.5 hover:bg-line/60 aria-[current=page]:bg-line/60">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-edge text-sm font-semibold">{initials}</span>
        <span className="flex min-w-0 flex-1 flex-col text-sm">
          <span className="truncate font-medium">{user?.name}</span>
          <span className="flex items-center gap-1 truncate text-xs text-mute"><Settings size={12} aria-hidden />Settings</span>
        </span>
      </NavLink>
      <LogoutButton />
    </div>
  );
}

const home = <Link to="/" aria-label="Mirror, go to overview" className="flex self-start px-2 max-[900px]:self-center max-[900px]:px-0"><MirrorLogo size={28} /></Link>;

function Sidebar() {
  const accounts = useAccounts();
  return (
    <nav aria-label="Main" className="sticky top-0 flex h-dvh w-64 shrink-0 flex-col gap-7 overflow-y-auto border-r border-line px-4 py-6 max-[900px]:hidden">
      {home}
      <div className="flex flex-col gap-1">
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
        <p className="px-3 pb-1 text-xs tracking-[0.06em] text-mute uppercase">Linked banks</p>
        {accounts.data?.accounts.map((account) => (
          <NavLink
            key={account.id}
            to={`/accounts/${account.id}`}
            className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-sm hover:bg-card aria-[current=page]:bg-card"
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
      <UserChip />
    </nav>
  );
}

function TopBar() {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-1 border-b border-line bg-ink/95 py-2.5 pr-2 pl-4 backdrop-blur min-[900px]:hidden sm:px-10">
      {home}
      <Button asChild variant="ghost" size="sm" className="ml-auto text-brand">
        <Link to="/link-bank"><Plus aria-hidden />Link bank</Link>
      </Button>
      <ThemeToggle />
      <Button asChild variant="ghost" size="icon">
        <NavLink to="/settings" aria-label="Settings" title="Settings"><Settings aria-hidden /></NavLink>
      </Button>
    </header>
  );
}

function TabBar() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-line bg-ink/95 px-1 pt-2 pb-2.5 backdrop-blur min-[900px]:hidden">
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} end className="group flex flex-col items-center gap-1 text-[11px] font-medium text-soft aria-[current=page]:text-paper">
          <span className="rounded-full px-4 py-1 group-aria-[current=page]:bg-lime group-aria-[current=page]:text-on-lime"><Icon size={20} aria-hidden /></span>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export function AppLayout() {
  return (
    <div className="relative min-h-dvh min-[900px]:flex">
      <Sidebar />
      <TopBar />
      <div className="fixed top-4 right-3 z-30 overflow-hidden rounded-full bg-ink/70 backdrop-blur-xl max-[900px]:hidden"><ThemeToggle /></div>
      <main className="flex min-w-0 flex-1 flex-col gap-4 px-4 pt-5 pb-24 sm:gap-6 sm:px-10 sm:pt-8 min-[900px]:pr-16! min-[900px]:pb-8"><Outlet /></main>
      <TabBar />
    </div>
  );
}
