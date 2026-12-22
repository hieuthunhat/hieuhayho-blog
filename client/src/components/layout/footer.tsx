import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ContactCTA from '@/components/home/contact-cta';
import NotebookArt from '@/components/home/notebook-art';
import StayConnected from '@/components/home/stay-connected';
import { hanoiTime } from '@/lib/hanoi-time';

export default function Footer() {
  const { pathname } = useLocation();
  // Admin screens are tools, not pages; the site footer only adds scroll there.
  return pathname.startsWith('/admin') ? null : <ContactSheet />;
}

const TIMELINE = [
  { year: '2022', label: 'HANU' },
  { year: '2025', label: 'Avada' },
  { year: '2026', label: 'Now' },
];

const link = 'decoration-sanguine/60 underline-offset-4 transition-colors hover:text-sanguine hover:underline';

/** Straight to the top, with no hash left in the address, and the keyboard starts again from the first link. */
function backToTop() {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  document.querySelector<HTMLElement>('a[href], button:not([disabled])')?.focus({ preventScroll: true });
}

function Note({ n, children }: { n: string; children: ReactNode }) {
  return (
    <li className="flex items-baseline">
      <span className="w-8 shrink-0 text-[0.75em] opacity-50">{n}.</span>
      {children}
    </li>
  );
}

/*
 * The contact sheet: the last part of the page's plain paper, closing every public page (spec 2026-12-19 §5,
 * layout A). From 860px the body sits left and the drawing has the right column to itself;
 * the strip runs full width below both. Narrower, it is one column: body, strip, then the
 * drawing, which hides below 480px. The drawing is never positioned over text. On home it
 * is the page's own plain paper (owner, 2026-12-19: one paper for every home section).
 * The title runs across the whole sheet, so it can be as large as a last page's heading;
 * on home the sheet fills the screen (owner review rv2.0: the sheet felt small).
 */
function ContactSheet() {
  const home = useLocation().pathname === '/';
  const [time, setTime] = useState(() => hanoiTime(new Date()));

  useEffect(() => {
    const interval = window.setInterval(() => setTime(hanoiTime(new Date())), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <footer
      id="site-contact"
      aria-labelledby="site-contact-title"
      className={`overflow-hidden border-t border-sepia/20 font-sans text-lg font-light text-sepia sm:text-xl ${home ? 'flex min-h-svh flex-col justify-center' : ''}`}
    >
      <div className="mx-auto grid w-full max-w-[1200px] gap-x-16 gap-y-10 px-6 pt-14 pb-10 min-[860px]:grid-cols-[minmax(0,1.25fr)_minmax(0,.75fr)] min-[860px]:px-12 min-[860px]:pt-20">
        <div data-sheet-head className="min-w-0 min-[860px]:col-span-2">
          <p className="m-0 text-base tracking-[0.04em] opacity-60">Contact</p>
          <StayConnected id="site-contact-title" />
          <div aria-hidden="true" className="mt-2 h-[3px] w-40 bg-sanguine opacity-75" />
        </div>

        <div data-sheet-body className="min-w-0">
          <p className="mt-0 mb-8 max-w-xl text-[clamp(1.25rem,2vw,1.75rem)] leading-snug">Questions, ideas, or just want to talk shop — I read every message.</p>
          <ContactCTA />
        </div>

        <div data-sheet-art aria-hidden="true" className="order-3 min-w-0 max-[479px]:hidden min-[860px]:order-none">
          <NotebookArt stage="sheet" scrub className="mx-auto block h-auto max-h-[560px] w-full" />
        </div>

        <div data-sheet-strip className="order-2 min-w-0 border-t-[1.5px] border-sepia pt-4 min-[860px]:order-none min-[860px]:col-span-2">
          <div className="flex flex-col gap-6 min-[860px]:flex-row min-[860px]:flex-wrap min-[860px]:items-end min-[860px]:justify-between">
            <div className="min-w-0">
              <p className="m-0 font-display text-[2.75rem] leading-[1.25] pb-3 min-[860px]:text-[4rem] font-bold">Nguyen Trong Hieu</p>
              <p className="m-0 text-base">Software engineer in Ha Noi — building web products end to end.</p>
            </div>

            <nav aria-label="pages">
              <ol className="m-0 list-none p-0 leading-snug">
                <Note n="I"><Link to="/" className={link}>Home</Link></Note>
                <Note n="II"><Link to="/blogs" className={link}>Writing</Link></Note>
                <Note n="III"><Link to="/contact" className={link}>Contact</Link></Note>
              </ol>
            </nav>

            <ol aria-label="timeline" className="m-0 flex w-fit list-none gap-7 border-t-[1.5px] border-sepia p-0 pt-1">
              {TIMELINE.map(({ year, label }) => (
                <li key={year} className="flex flex-col items-center leading-tight">
                  <b className="font-normal">{year}</b>
                  <span className="text-sm opacity-70">{label}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 text-base">
            <p className="m-0 opacity-75">
              © 2026 Nguyen Trong Hieu · Made with care · Ha Noi <time>{time}</time>
            </p>
            <button type="button" onClick={backToTop} className={`cursor-pointer ${link}`}>↑ Back to top</button>
          </div>
        </div>
      </div>
    </footer>
  );
}
