import { Link } from 'react-router';
import type { useAccounts } from '../data';
import { naira } from '../money';
import { BankLogo } from './BankLogo';

export function LinkedAccounts({ banks, linkTo }: { banks: ReturnType<typeof useAccounts>; linkTo?: (id: string) => string }) {
  const accounts = banks.data?.accounts ?? [];
  return (
    <>
      <h2 className="font-sans text-xs font-normal tracking-[0.06em] text-mute uppercase">Total balance</h2>
      <p className="font-display text-[44px] leading-none font-semibold tracking-[-0.03em]">{naira(banks.data?.totalBalanceKobo ?? 0)}</p>
      {banks.isError ? (
        <p role="alert" className="text-sm text-danger">{banks.error.message}</p>
      ) : (
        <p className="text-sm text-soft">
          {accounts.length ? `Across ${accounts.length} linked ${accounts.length === 1 ? 'account' : 'accounts'}` : 'No banks linked yet'}
        </p>
      )}
      {accounts.length ? (
        <ul className="flex flex-col gap-2.5">
          {accounts.map((account) => {
            const row = 'flex items-center gap-3 rounded-[14px] border border-line bg-card px-4 py-3.5';
            const content = (
              <>
                <BankLogo name={account.institutionName} className="size-9" />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate font-semibold">{account.institutionName}</span>
                  <span className="text-xs text-mute">••{account.last4}{account.source === 'PRACTICE' && ' · Practice'}</span>
                </span>
                <span className="font-display text-lg font-semibold">{account.balanceKobo === null ? '–' : naira(account.balanceKobo)}</span>
              </>
            );
            return (
              <li key={account.id}>
                {linkTo ? <Link to={linkTo(account.id)} className={`${row} hover:border-mute`}>{content}</Link> : <div className={row}>{content}</div>}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-[14px] border border-dashed border-edge p-5 text-center text-sm text-mute">Banks you link show up here.</p>
      )}
    </>
  );
}
