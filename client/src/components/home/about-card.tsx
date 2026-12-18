import { useEffect, useId, useLayoutEffect, useRef, useState, type Ref } from 'react';
import { clamp, usePrefersReducedMotion } from '@/lib/scroll-stage';
import { cn } from '@/lib/utils';
import type { IntroInput } from '@/lib/types';
import { formatStat, parseStat } from './stat-count';

export type AboutCardProps = {
  intro: IntroInput;
  active: number;
  onSelect: (i: number) => void;
  railProgress: number;
  revealProgress: number;
  photoRef?: Ref<HTMLDivElement>;
};

const pad = (n: number) => String(n).padStart(2, '0');
const scrambleChars = 'abcdefghijklmnopqrstuvwxyz0123456789/—_';
// Slide transition, ms: text leaves, then enters; the image wipe spans the whole transition.
const SLIDE_MS = 420;
const TEXT_OUT_MS = 110;
const TEXT_IN_MS = 220;
const CAPTION_MS = 260;

function StatValue({ value, revealed, reduced }: { value: string; revealed: boolean; reduced: boolean }) {
  const [started, setStarted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => { if (revealed) setStarted(true); }, [revealed]);
  useEffect(() => {
    if (!started || reduced || !parseStat(value)) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const ms = now - start;
      setElapsed(ms);
      if (ms < 1200) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [started, reduced, value]);
  const parsed = parseStat(value);
  const duration = parsed?.year ? 450 : 1200;
  const done = reduced || elapsed >= duration || !parsed;
  const text = done ? value : formatStat(parsed, 1 - (1 - clamp(elapsed / duration)) ** 3);
  return <b className="block font-display text-[31px] leading-none font-bold tabular-nums md:text-[42px]" aria-label={value}><span aria-hidden>{text}</span></b>;
}

/** A steel paper clip holding the sheet to the page, drawn over its top edge between header label and controls. */
function PaperClip() {
  return (
    <svg data-paper-clip aria-hidden="true" viewBox="0 0 22 60" className="pointer-events-none absolute -top-7 left-1/2 h-[60px] w-[22px] -translate-x-1/2 rotate-[4deg] overflow-visible">
      <path d="M7 44 V11 a4.5 4.5 0 0 1 9 0 V47 a7 7 0 0 1 -14 0 V9 a9 9 0 0 1 18 0 V40" fill="none" stroke="#6f6457" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M8.2 12 V42" fill="none" stroke="#f7efdc" strokeWidth=".6" strokeLinecap="round" opacity=".7" />
    </svg>
  );
}

function Body({ body }: { body: string }) {
  return <>{body.split(/\n\s*\n/).map((paragraph, index) => {
    const lines = paragraph.trim().split('\n');
    if (lines.every(line => line.startsWith('- '))) {
      return <ul key={index} className="mb-3 list-disc space-y-1 pl-5 marker:text-primary">{lines.map((line, item) => <li key={item}>{line.slice(2)}</li>)}</ul>;
    }
    const end = paragraph.search(/[.!?](?:\s|$)/);
    return <p key={index} className="mb-3">{index === 0 ? <><strong className="font-medium text-foreground">{end < 0 ? paragraph : paragraph.slice(0, end + 1)}</strong>{end < 0 ? '' : paragraph.slice(end + 1)}</> : paragraph}</p>;
  })}</>;
}

export default function AboutCard({ intro, active, onSelect, railProgress, revealProgress, photoRef }: AboutCardProps): JSX.Element {
  const reduced = usePrefersReducedMotion();
  const id = useId();
  const tabsRef = useRef<HTMLDivElement>(null);
  const previous = useRef(active);
  const [transition, setTransition] = useState({ from: active, to: active, elapsed: SLIDE_MS });
  const [pill, setPill] = useState({ left: 4, width: 0 });
  const slide = intro.slides[active];

  useLayoutEffect(() => {
    const measure = () => {
      const tab = tabsRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[active];
      if (tab) setPill({ left: tab.offsetLeft, width: tab.offsetWidth });
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    if (tabsRef.current) observer?.observe(tabsRef.current);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, [active, intro.slides]);

  useEffect(() => {
    const from = previous.current;
    previous.current = active;
    if (reduced || from === active) {
      setTransition({ from: active, to: active, elapsed: SLIDE_MS });
      return;
    }
    const start = performance.now();
    let frame = 0;
    setTransition({ from, to: active, elapsed: 0 });
    const tick = (now: number) => {
      const elapsed = now - start;
      setTransition({ from, to: active, elapsed });
      if (elapsed < SLIDE_MS) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, reduced]);

  const moving = !reduced && transition.to === active && transition.elapsed < SLIDE_MS;
  const direction = Math.sign(active - transition.from) || 1;
  const outgoing = moving && transition.elapsed < TEXT_OUT_MS;
  const textProgress = outgoing ? clamp(transition.elapsed / TEXT_OUT_MS) : 1 - (1 - clamp((transition.elapsed - TEXT_OUT_MS) / TEXT_IN_MS)) ** 3;
  const textOffset = moving ? outgoing ? -direction * 28 * textProgress : direction * 28 * (1 - textProgress) : 0;
  const textOpacity = moving ? outgoing ? 1 - textProgress : textProgress : 1;
  const caption = `fig. ${pad(active + 1)} — ${slide?.label ?? ''}`;
  const captionProgress = moving ? clamp(transition.elapsed / CAPTION_MS) : 1;
  const scrambledCaption = captionProgress >= 1 ? caption : Array.from(caption, (char, index) => index / caption.length < captionProgress || char === ' ' ? char : scrambleChars[Math.floor(Math.random() * scrambleChars.length)]).join('');
  const reveal = reduced ? 1 : clamp(revealProgress);
  const select = (index: number, focus = false) => {
    if (index < 0 || index >= intro.slides.length) return;
    onSelect(index);
    if (focus) tabsRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[index]?.focus();
  };

  return (
    // A sheet of paper clipped to the page: no card border, a soft shadow under it.
    <div data-about-card aria-label="about me" className="relative w-full rounded-[3px] bg-[#f7efdc] text-sm text-card-foreground shadow-[0_1px_2px_rgb(58_36_16/0.14),0_22px_44px_-14px_rgb(58_36_16/0.4)]">
      <PaperClip />
      <div className="p-6">
        <header className="flex items-center justify-between gap-2 border-b pb-4">
          <span className="flex items-center gap-2 text-sm text-muted-foreground"><span className="text-sanguine">■</span>02 — about</span>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{pad(slide ? active + 1 : 0)} / {pad(intro.slides.length)}</span>
            <button type="button" aria-label="previous slide" disabled={active <= 0} onClick={() => select(active - 1)} className="size-8 rounded-full border hover:bg-secondary disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring">←</button>
            <button type="button" aria-label="next slide" disabled={active >= intro.slides.length - 1} onClick={() => select(active + 1)} className="size-8 rounded-full border hover:bg-secondary disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring">→</button>
          </div>
        </header>
        <div className="grid min-w-0 gap-3.5 py-3.5 md:grid-cols-[minmax(0,1fr)_minmax(0,.85fr)] md:gap-10 md:py-7" style={{ opacity: reveal, transform: `translateY(${(1 - reveal) * 24}px)` }}>
          <div className="min-w-0">
            <div ref={tabsRef} role="tablist" aria-label="about slides" className="relative mb-5 flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-full bg-secondary p-1" onKeyDown={event => {
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
              event.preventDefault();
              const focused = Number((event.target as HTMLElement).closest('[data-slide-index]')?.getAttribute('data-slide-index') ?? active);
              select(focused + (event.key === 'ArrowRight' ? 1 : -1), true);
            }}>
              <span aria-hidden className="absolute inset-y-1 rounded-full bg-card shadow-sm transition-[left,width] duration-400 motion-reduce:transition-none" style={{ left: pill.left, width: pill.width, transitionTimingFunction: 'cubic-bezier(.6,0,.2,1)' }} />
              {intro.slides.map((item, index) => <button key={index} id={`${id}-tab-${index}`} data-slide-index={index} type="button" role="tab" aria-selected={index === active} aria-controls={`${id}-panel`} tabIndex={index === active ? 0 : -1} onClick={() => select(index)} className={cn('relative shrink-0 rounded-full px-2.5 py-1.5 text-[13px] focus-visible:ring-2 focus-visible:ring-ring md:px-3.5 md:text-sm', index === active ? 'text-foreground' : 'text-muted-foreground')}><span className="mr-1.5 text-[11px] text-sanguine">{pad(index + 1)}</span>{item.label}</button>)}
            </div>
            <div aria-hidden className="mb-4 flex max-w-[260px] gap-1.5">
              {intro.slides.map((_, index) => <span key={index} className="h-0.5 flex-1 overflow-hidden rounded bg-secondary"><span data-rail-fill className="block h-full bg-primary" style={{ width: `${(index < active ? 1 : index === active ? clamp(railProgress) : 0) * 100}%` }} /></span>)}
            </div>
            <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${active}`} tabIndex={0} className={cn('text-[15px] leading-[1.6] text-muted-foreground md:min-h-[11.2em] md:text-lg', !reduced && 'max-md:h-[9.6em] max-md:overflow-hidden max-md:[mask-image:linear-gradient(#000_80%,transparent)]')}>
              <div style={{ opacity: textOpacity, transform: `translateX(${textOffset}px)`, filter: `blur(${(1 - textOpacity) * 6}px)` }}><Body body={(outgoing ? intro.slides[transition.from] : slide)?.body ?? ''} /></div>
            </div>
          </div>
          <figure className="min-w-0 max-md:-order-1">
            <div ref={photoRef} className="relative aspect-video overflow-hidden rounded-[10px] bg-secondary md:aspect-[4/3]">
              {intro.slides.map((item, index) => item.image && <img key={index} src={item.image} alt="" decoding="async" data-carry-source={index === active && !reduced ? '' : undefined} data-carry-src={index === active && !reduced ? item.image : undefined} className="absolute inset-0 h-full w-full object-cover" style={{
                opacity: index === active || moving && index === transition.from ? 1 : 0,
                zIndex: index === active ? 2 : moving && index === transition.from ? 1 : 0,
                clipPath: index === active && moving ? direction > 0 ? `inset(0 0 0 ${(1 - clamp(transition.elapsed / SLIDE_MS)) * 100}%)` : `inset(0 ${(1 - clamp(transition.elapsed / SLIDE_MS)) * 100}% 0 0)` : 'inset(0)',
                transform: index === active && moving ? `scale(${1 + .12 * (1 - clamp(transition.elapsed / SLIDE_MS))})` : 'none',
              }} />)}
            </div>
            <figcaption className="mt-2 min-h-[1.5em] text-[13px] text-muted-foreground" aria-label={caption}><span aria-hidden>{scrambledCaption}</span></figcaption>
          </figure>
        </div>
        {intro.stats.length > 0 && <ul aria-label="at a glance" className="-mx-6 -mb-6 grid grid-cols-2 border-t md:grid-cols-4" style={{ opacity: reveal }}>
          {intro.stats.map((stat, index) => <li key={`${index}-${stat.value}`} className="min-w-0 border-l px-6 py-3 first:border-l-0 max-md:[&:nth-child(odd)]:border-l-0 max-md:[&:nth-child(n+3)]:border-t md:py-4">
            <StatValue value={stat.value} revealed={revealProgress >= 1} reduced={reduced} />
            <span className="text-xs text-muted-foreground">{stat.label}</span>
          </li>)}
        </ul>}
      </div>
    </div>
  );
}
