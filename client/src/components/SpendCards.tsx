import { useCards } from '../data';
import { naira } from '../money';
import type { Period } from '../data';
import { PERIODS, type Filters } from '../useFilters';
import { ErrorNote } from './ErrorNote';

export function SpendCards({ account, selected, onSelect }: { account: string; selected: Filters['period']; onSelect: (period: Period) => void }) {
  const cards = useCards(account);
  if (cards.isError) return <ErrorNote error={cards.error} retry={cards.refetch} />;
  return (
    <section aria-label="Spending" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {PERIODS.map(({ id, title }) => {
        const card = cards.data?.[id];
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected === id}
            onClick={() => onSelect(id)}
            className={`rounded-2xl border bg-card p-4 text-left transition-colors sm:p-5 ${selected === id ? 'border-brand ring-1 ring-brand' : 'border-line hover:border-edge'}`}
          >
            <span className="block font-sans text-xs font-normal tracking-[0.06em] text-mute uppercase">{title}</span>
            {card ? (
              <>
                <span className="mt-2.5 block font-display text-xl sm:text-[26px] font-semibold tracking-[-0.02em]">{naira(card.spentKobo)}</span>
                <span className="mt-1.5 block text-[13px] text-soft">spent · <span className="text-brand">{naira(card.receivedKobo)}</span> in</span>
              </>
            ) : (
              <span className="mt-3 block h-14 animate-pulse rounded-md bg-accent" />
            )}
          </button>
        );
      })}
    </section>
  );
}
