import { useEffect, useId, useLayoutEffect, useRef, useState, type Ref } from 'react';
import { clamp, usePrefersReducedMotion } from '@/lib/scroll-stage';
import { cn } from '@/lib/utils';
import type { IntroInput } from '@/lib/types';
import { formatStat, parseStat } from './stat-count';
import WaxSeal from '@/components/blog/wax-seal';
import { capFirst } from '@/lib/cap-first';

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
  const text = unstar(done ? value : formatStat(parsed, 1 - (1 - clamp(elapsed / duration)) ** 3));
  return <b className="block font-display text-[31px] leading-none font-bold tabular-nums md:text-[42px]" aria-label={unstar(value)}><span aria-hidden>{text}</span></b>;
}

/** Period ratings: a printed star is anachronistic (and falls back to an emoji face), so "4.9★" reads "4.9/5". */
const unstar = (text: string) => text.replace(/\s*★/g, '/5');

function Body({ body }: { body: string }) {
  return <>{unstar(body).split(/\n\s*\n/).map((paragraph, index) => {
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
  const panelRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const slide = intro.slides[active];

  // On a short phone the text scrolls inside the panel: fade its foot only while there is more below.
  const measureMore = () => {
    const panel = panelRef.current;
    if (panel) setMore(panel.scrollHeight - panel.clientHeight - panel.scrollTop > 4);
  };
  useLayoutEffect(() => {
    if (panelRef.current) panelRef.current.scrollTop = 0;
    measureMore();
    const observer = typeof ResizeObserver === 'undefined' || !panelRef.current ? null : new ResizeObserver(measureMore);
    if (panelRef.current) observer?.observe(panelRef.current);
    return () => observer?.disconnect();
  }, [active]);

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
  const caption = `Fig. ${pad(active + 1)} — ${capFirst(slide?.label ?? '')}`;
  const captionProgress = moving ? clamp(transition.elapsed / CAPTION_MS) : 1;
  const scrambledCaption = captionProgress >= 1 ? caption : Array.from(caption, (char, index) => index / caption.length < captionProgress || char === ' ' ? char : scrambleChars[Math.floor(Math.random() * scrambleChars.length)]).join('');
  const reveal = reduced ? 1 : clamp(revealProgress);
  const select = (index: number, focus = false) => {
    if (index < 0 || index >= intro.slides.length) return;
    onSelect(index);
    if (focus) tabsRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[index]?.focus();
  };

  return (
    // A sheet of the same old paper, sealed to the page with red wax: no card border, a soft shadow under it.
    <div data-about-card aria-label="about me" className="relative w-full rounded-[3px] bg-card text-sm text-card-foreground shadow-[0_1px_2px_rgb(58_36_16/0.14),0_22px_44px_-14px_rgb(58_36_16/0.4)]">
      <WaxSeal className="pointer-events-none absolute -top-7 left-1/2 size-14 -translate-x-1/2 -rotate-6 drop-shadow-[0_2px_2px_rgb(40_14_6/0.45)]" />
      <div className="p-6">
        <header className="flex items-center justify-between gap-2 border-b pb-4">
          <span className="flex items-center gap-2 text-sm text-muted-foreground"><span className="text-sanguine">■</span>02 — About</span>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{pad(slide ? active + 1 : 0)} / {pad(intro.slides.length)}</span>
            <button type="button" aria-label="previous slide" disabled={active <= 0} onClick={() => select(active - 1)} className="-my-2 inline-flex min-h-11 min-w-11 items-center justify-center text-lg text-ink hover:text-sanguine disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sanguine">←</button>
            <button type="button" aria-label="next slide" disabled={active >= intro.slides.length - 1} onClick={() => select(active + 1)} className="-my-2 inline-flex min-h-11 min-w-11 items-center justify-center text-lg text-ink hover:text-sanguine disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sanguine">→</button>
          </div>
        </header>
        <div className="grid min-w-0 gap-3.5 py-3.5 md:grid-cols-[minmax(0,1fr)_minmax(0,.85fr)] md:gap-10 md:py-7" style={{ opacity: reveal, transform: `translateY(${(1 - reveal) * 24}px)` }}>
          <div className="min-w-0">
            <div ref={tabsRef} role="tablist" aria-label="about slides" className="relative mb-5 flex w-fit max-w-full gap-1 overflow-x-auto overflow-y-hidden border-b border-ink/20" onKeyDown={event => {
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
              event.preventDefault();
              const focused = Number((event.target as HTMLElement).closest('[data-slide-index]')?.getAttribute('data-slide-index') ?? active);
              select(focused + (event.key === 'ArrowRight' ? 1 : -1), true);
            }}>
              <span aria-hidden className="absolute bottom-0 left-0 h-[2px] w-px origin-left bg-sanguine transition-transform duration-400 motion-reduce:transition-none" style={{ transform: `translateX(${pill.left}px) scaleX(${pill.width})`, transitionTimingFunction: 'cubic-bezier(.6,0,.2,1)' }} />
              {intro.slides.map((item, index) => <button key={index} id={`${id}-tab-${index}`} data-slide-index={index} type="button" role="tab" aria-selected={index === active} aria-controls={`${id}-panel`} tabIndex={index === active ? 0 : -1} onClick={() => select(index)} className={cn('relative shrink-0 px-2.5 py-1.5 text-[13px] focus-visible:outline-2 focus-visible:outline-sanguine md:px-3.5 md:text-sm', index === active ? 'text-foreground' : 'text-muted-foreground')}><span className="mr-1.5 text-[11px] text-sanguine">{pad(index + 1)}</span>{capFirst(item.label)}</button>)}
            </div>
            <div aria-hidden className="mb-4 flex max-w-[260px] gap-1.5">
              {intro.slides.map((_, index) => <span key={index} className="h-px flex-1 overflow-hidden bg-ink/20"><span data-rail-fill className="block h-full bg-sanguine" style={{ width: `${(index < active ? 1 : index === active ? clamp(railProgress) : 0) * 100}%` }} /></span>)}
            </div>
            {/* As tall as the longest slide (every body sits in it unseen), so the card does not jump between slides.
                On a phone the pinned stage is one screen: when the text would push the card past it, the text scrolls here. */}
            <div ref={panelRef} id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${active}`} tabIndex={0} data-more={more ? '' : undefined} onScroll={measureMore}
              className={cn('grid text-[15px] leading-[1.6] text-muted-foreground md:min-h-[11.2em] md:text-lg', !reduced && 'max-md:max-h-[max(6.4em,calc(100svh-610px))] max-md:overflow-y-auto max-md:data-more:[mask-image:linear-gradient(#000_75%,transparent)] max-md:[@media(max-height:760px)]:max-h-[max(6.4em,calc(100svh-540px))]')}>
              {intro.slides.map((item, index) => <div key={index} data-body-sizer aria-hidden="true" className="invisible [grid-area:1/1]"><Body body={item.body} /></div>)}
              <div className="[grid-area:1/1]" style={{ opacity: textOpacity, transform: `translateX(${textOffset}px)`, filter: `blur(${(1 - textOpacity) * 6}px)` }}><Body body={(outgoing ? intro.slides[transition.from] : slide)?.body ?? ''} /></div>
            </div>
          </div>
          <figure className="min-w-0 max-md:-order-1">
            <div ref={photoRef} className="relative aspect-video overflow-hidden max-md:[@media(max-height:760px)]:aspect-[21/9] border border-ink/70 bg-secondary outline outline-1 outline-offset-[3px] outline-ink/30 md:aspect-[4/3]">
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
          {intro.stats.map((stat, index) => <li key={`${index}-${stat.value}`} className="min-w-0 border-l px-6 py-3 first:border-l-0 max-md:[&:nth-child(odd)]:border-l-0 max-md:[&:nth-child(n+3)]:border-t max-md:[@media(max-height:760px)]:py-2 md:py-4">
            <StatValue value={stat.value} revealed={revealProgress >= 1} reduced={reduced} />
            <span className="text-xs text-muted-foreground">{capFirst(stat.label)}</span>
          </li>)}
        </ul>}
      </div>
    </div>
  );
}
