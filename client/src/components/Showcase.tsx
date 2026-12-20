import { Landmark, Lock, Pause, PieChart, Play, Tags, Users, type LucideIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

const SLIDE_MS = 6000;

type Slide = { icon: LucideIcon; title: string; text: string; caption: string; card: ReactNode };

const big = 'font-display text-3xl font-semibold tracking-[-0.02em]';
const row = 'flex items-center justify-between gap-4 text-sm';

const SPEND = [[27, '#F2C53D'], [19, '#7CA7FF'], [17, '#F2994A'], [14, '#F28BC0'], [23, '#3A403C']] as const;
const COMPARE = [['Food', 72, 48], ['Transport', 40, 64], ['Bills', 55, 35]] as const;

const SLIDES: Slide[] = [
  {
    icon: PieChart,
    title: 'Your bank shows you a list. Mirror shows you what it adds up to.',
    text: 'Link your Nigerian bank accounts, see every naira in and out, and find out where your money really goes.',
    caption: 'Your November, mirrored',
    card: (
      <>
        <p className={big}>₦380,400 spent</p>
        <p className="text-sm text-soft">Food was your top category, 27% of everything you spent.</p>
        <div className="flex h-2.5 gap-1.5">
          {SPEND.map(([share, colour]) => (
            <span key={colour} className="grow-bar rounded-[3px]" style={{ flex: share, background: colour }} />
          ))}
        </div>
      </>
    ),
  },
  {
    icon: Landmark,
    title: 'All your banks. One clear balance.',
    text: 'Stop jumping between apps. Bring every account together and see what you really have.',
    caption: 'Total balance',
    card: (
      <>
        <p className={big}>₦229,412</p>
        <p className={row}><span className="text-soft">GTBank ••4821</span>₦155,644</p>
        <p className={row}><span className="text-soft">Access Bank ••0937</span>₦73,768</p>
      </>
    ),
  },
  {
    icon: Tags,
    title: 'Mystery payments, sorted once.',
    text: 'Mirror groups your spending for you. If a payment makes no sense, tell us once and we’ll remember it.',
    caption: 'Needs your help',
    card: (
      <>
        <p className={row}><span className="font-medium">PG00001</span>−₦5,000</p>
        <p className="flex items-center gap-3 text-sm">
          <span className="rounded-full border border-edge px-3 py-1 text-mute">Other</span>→
          <span className="rounded-full bg-[#F2994A]/15 px-3 py-1 text-[#F2994A]">Bills</span>
        </p>
        <p className="text-sm text-lime">✓ We’ll remember this one</p>
      </>
    ),
  },
  {
    icon: Users,
    title: 'Compare with your partner, not your receipts.',
    text: 'Invite someone you trust and see how your months line up. Your transactions always stay yours.',
    caption: 'You and Tunde',
    card: (
      <>
        {COMPARE.map(([name, you, them]) => (
          <div key={name} className="grid grid-cols-[1fr_72px_1fr] items-center gap-3 text-sm">
            <span className="grow-bar ml-auto h-2.5 origin-right rounded-[3px] bg-lime" style={{ width: `${you}%` }} />
            <span className="text-center text-soft">{name}</span>
            <span className="grow-bar h-2.5 rounded-[3px] bg-lime/35" style={{ width: `${them}%` }} />
          </div>
        ))}
        <p className="flex items-center gap-2 text-[13px] text-mute"><Lock size={13} aria-hidden />Totals and percentages only</p>
      </>
    ),
  },
];

/** The moving side of the sign up page. It waits while someone hovers, and starts paused if they prefer less motion. */
export function Showcase() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!playing || hovered) return;
    const timer = setTimeout(() => setActive((active + 1) % SLIDES.length), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [active, playing, hovered]);

  return (
    <div className="flex flex-1 flex-col gap-8" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      {/* All slides share one grid cell, so the tallest sets the height and nothing jumps. */}
      <div className="grid">
        {SLIDES.map(({ icon: Icon, title, text, caption, card }, i) => (
          <div
            key={title}
            data-active={i === active}
            inert={i !== active}
            className="slide col-start-1 row-start-1 flex flex-col gap-8"
          >
            <div className="flex max-w-[520px] flex-col gap-4">
              <span className="grid size-11 place-items-center rounded-xl bg-lime/10 text-lime"><Icon size={22} aria-hidden /></span>
              <h1 className="text-4xl leading-[1.08] sm:text-5xl">{title}</h1>
              <p className="text-[17px] leading-relaxed text-soft">{text}</p>
            </div>
            <div className="flex w-full max-w-[420px] flex-col gap-3.5 rounded-[20px] border border-line bg-card p-6">
              <p className="text-xs tracking-[0.06em] text-mute uppercase">Example: {caption}</p>
              {card}
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-1">
        {SLIDES.map((slide, i) => (
          <button
            key={slide.title}
            aria-label={`Show slide ${i + 1} of ${SLIDES.length}`}
            aria-current={i === active}
            onClick={() => setActive(i)}
            className="group grid h-8 place-items-center px-1"
          >
            <span className="block h-1.5 w-1.5 rounded-full bg-edge transition-all duration-500 group-hover:bg-mute group-aria-[current=true]:w-8 group-aria-[current=true]:bg-lime" />
          </button>
        ))}
        <button aria-label={playing ? 'Pause slides' : 'Play slides'} onClick={() => setPlaying(!playing)} className="ml-2 grid size-8 place-items-center rounded-lg text-mute hover:text-paper">
          {playing ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}
        </button>
      </div>
    </div>
  );
}
