import { useState } from 'react';
import type { Summary } from '../data';
import { monthName } from '../dates';
import { naira } from '../money';

export function InOutChart({ series }: { series: Summary['series'] }) {
  const [picked, setPicked] = useState(series.length - 1);
  const max = Math.max(1, ...series.flatMap((m) => [m.receivedKobo, m.spentKobo]));
  const height = (kobo: number) => `${(kobo / max) * 100}%`;
  const month = series[picked] ?? series[series.length - 1];
  return (
    <>
      <p className="text-sm text-soft" aria-live="polite">
        {monthName(month.bucket, 'long')}: <span className="text-lime">{naira(month.receivedKobo)} in</span> · {naira(month.spentKobo)} out
      </p>
      <div className="flex h-[250px] justify-between gap-1.5">
        {series.map((m, i) => (
          <button
            key={m.bucket}
            type="button"
            aria-label={`${monthName(m.bucket, 'long')}: ${naira(m.receivedKobo)} in, ${naira(m.spentKobo)} out`}
            aria-pressed={i === picked}
            onMouseEnter={() => setPicked(i)}
            onFocus={() => setPicked(i)}
            onClick={() => setPicked(i)}
            className="group flex flex-1 flex-col items-center rounded-lg px-1 pt-1 aria-pressed:bg-line/60"
          >
            <span className="flex w-full flex-1 items-end justify-center">
              <span className="w-3/5 max-w-10 rounded-t-md rounded-b-xs bg-lime transition-[height] duration-500" style={{ height: height(m.receivedKobo) }} />
            </span>
            <span className="my-[3px] h-px w-full bg-edge" />
            <span className="flex w-full flex-1 items-start justify-center">
              <span className="w-3/5 max-w-10 rounded-t-xs rounded-b-md bg-lime/35 transition-[height] duration-500" style={{ height: height(m.spentKobo) }} />
            </span>
            <span className="py-1.5 text-xs text-mute group-aria-pressed:text-paper">{monthName(m.bucket, 'short')}</span>
          </button>
        ))}
      </div>
    </>
  );
}
