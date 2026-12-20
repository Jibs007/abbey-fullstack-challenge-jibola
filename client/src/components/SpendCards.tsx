import { useCards } from '../data';
import { naira } from '../money';
import { PERIODS, type Filters } from '../useFilters';
import { ErrorNote } from './ErrorNote';
import { Skeleton } from './ui/skeleton';

export function SpendCards({ account, selected }: { account: string; selected: Filters['period'] }) {
  const cards = useCards(account);
  if (cards.isError) return <ErrorNote error={cards.error} retry={cards.refetch} />;
  return (
    <section aria-label="Spending" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {PERIODS.map(({ id, title }) => {
        const card = cards.data?.[id];
        return (
          <div key={id} className={`rounded-2xl border bg-card p-4 sm:p-5 ${selected === id ? 'border-brand ring-1 ring-brand' : 'border-line'}`}>
            <h2 className="font-sans text-xs font-normal tracking-[0.06em] text-mute uppercase">{title}</h2>
            {card ? (
              <>
                <p className="mt-2.5 font-display text-xl sm:text-[26px] font-semibold tracking-[-0.02em]">{naira(card.spentKobo)}</p>
                <p className="mt-1.5 text-[13px] text-soft">spent · <span className="text-brand">{naira(card.receivedKobo)}</span> in</p>
              </>
            ) : (
              <Skeleton className="mt-3 h-14" />
            )}
          </div>
        );
      })}
    </section>
  );
}
