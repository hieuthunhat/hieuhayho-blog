import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import NotebookArt from '@/components/home/notebook-art';
import { CONTACT_EMAIL, socials } from '@/content/socials';
import { hanoiTime } from '@/lib/hanoi-time';
import { cn } from '@/lib/utils';

export default function Footer() {
  const { pathname } = useLocation();
  // Admin screens are tools, not pages; the site footer only adds scroll there.
  return pathname.startsWith('/admin') ? null : <SiteFooter />;
}

const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
const TIMELINE = [
  { year: '2022', label: 'HANU' },
  { year: '2025', label: 'Avada' },
  { year: '2026', label: 'now' },
];

/*
 * The footer is the journey's last page: a whole notebook sheet (NotebookArt "footer").
 * From 860px the owner's info sits on the sheet in handwriting, at the approved mockup's
 * positions: `at(x, y)` takes a point on the 1200×800 sheet, and sizes use `cqw` so the
 * writing scales with the sheet. Below 860px the drawing stays whole and the info flows
 * under it in one column, on the same parchment.
 */
const at = (x: number, y: number, extra: Record<string, string> = {}) =>
  ({ '--x': `${(x / 1200) * 100}%`, '--y': `${(y / 800) * 100}%`, ...extra }) as CSSProperties;
const placed = 'min-[860px]:absolute min-[860px]:left-[var(--x)] min-[860px]:top-[var(--y)]';
// Sizes on the 1200-wide sheet, as container width units.
const cqw = (px: number) => `${((px / 1200) * 100).toFixed(2)}cqw`;
const link = 'decoration-sanguine/60 underline-offset-4 hover:text-sanguine hover:underline focus-visible:outline-offset-4';

function Note({ n, children }: { n: string; children: ReactNode }) {
  return (
    <span className="flex items-baseline">
      <span className="w-9 shrink-0 text-[0.7em] opacity-70 min-[860px]:w-[1.85em]">{n}.</span>
      {children}
    </span>
  );
}

function SiteFooter() {
  const [time, setTime] = useState(() => hanoiTime(new Date()));

  useEffect(() => {
    const interval = window.setInterval(() => setTime(hanoiTime(new Date())), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  const profiles = socials.filter((social) => social.href.startsWith('https://'));
  const noteSize = { '--note': cqw(24), '--head': cqw(17) } as CSSProperties;

  return (
    <footer className="overflow-hidden bg-[#eedcb4] font-[family-name:var(--font-hand)] text-[#2a1406]">
      <div className="relative mx-auto max-w-[1400px] [container-type:inline-size]">
        <NotebookArt stage="footer" className="block w-full" />
        <div className="relative px-8 pt-6 pb-10 min-[860px]:absolute min-[860px]:inset-0 min-[860px]:p-0" style={noteSize}>
          {/* The sanguine stroke under the name and the timeline's ruler, on the sheet's grid. */}
          <svg aria-hidden="true" viewBox="0 0 1200 800" className="pointer-events-none absolute inset-0 hidden size-full min-[860px]:block">
            <path d="M646 118 C760 108 900 126 1010 114 S1130 106 1150 118" fill="none" stroke="#a8462a" strokeWidth="2.4" strokeLinecap="round" opacity=".75" />
            <path d={`M420 740 H620 ${Array.from({ length: 21 }, (_, i) => `M${420 + i * 10} 740 V${740 - (i % 5 ? 4 : 9)}`).join(' ')}`} fill="none" stroke="#2a1406" strokeWidth="1" strokeLinecap="round" />
          </svg>
          <Link
            to="/"
            style={at(1150, 0, { '--s': cqw(28) })}
            className={cn('mb-1 block w-fit text-[1.5rem] leading-none font-bold text-sanguine min-[860px]:mb-0 min-[860px]:-translate-x-full min-[860px]:text-[length:var(--s)]', placed, link)}
          >
            hieu.dev
          </Link>
          <p
            style={at(640, 34, { '--s': cqw(84) })}
            className={cn('m-0 font-[family-name:var(--font-name)] text-[3.5rem] leading-none whitespace-nowrap min-[860px]:text-[length:var(--s)]', placed)}
          >
            Nguyễn Trọng Hiếu
          </p>
          <p
            style={at(648, 128, { '--s': cqw(21) })}
            className={cn('mt-2 mb-8 max-w-md text-lg font-medium leading-snug min-[860px]:m-0 min-[860px]:max-w-none min-[860px]:whitespace-nowrap min-[860px]:text-[length:var(--s)]', placed)}
          >
            software engineer in Hà Nội — building web products end to end.
          </p>

          <nav
            aria-label="pages"
            style={at(650, 645)}
            className={cn('mb-6 flex flex-col gap-1 text-[1.4rem] font-bold leading-tight min-[860px]:m-0 min-[860px]:gap-0 min-[860px]:text-[length:var(--note)] min-[860px]:leading-[1.17]', placed)}
          >
            <p className="m-0 text-base font-normal opacity-70 min-[860px]:text-[length:var(--head)]">pages</p>
            <Note n={ROMAN[0]}><Link to="/" className={link}>home</Link></Note>
            <Note n={ROMAN[1]}><Link to="/blogs" className={link}>blog</Link></Note>
            <Note n={ROMAN[2]}><Link to="/contact" className={link}>contact</Link></Note>
            <Note n={ROMAN[3]}>
              <span className="opacity-60" title="coming later">
                <span>projects</span> — <span>soon</span>
              </span>
            </Note>
          </nav>
          <nav
            aria-label="elsewhere"
            style={at(930, 645)}
            className={cn('mb-8 flex flex-col gap-1 text-[1.4rem] font-bold leading-tight min-[860px]:m-0 min-[860px]:gap-0 min-[860px]:text-[length:var(--note)] min-[860px]:leading-[1.17]', placed)}
          >
            <p className="m-0 text-base font-normal opacity-70 min-[860px]:text-[length:var(--head)]">elsewhere</p>
            {/* Profiles only: mail gets its own row, and the phone lives on /contact. */}
            {profiles.map((social, i) => (
              <Note key={social.label} n={ROMAN[4 + i]}>
                <a href={social.href} target="_blank" rel="noreferrer" className={link}>
                  {social.label} <span aria-hidden="true">↗</span>
                </a>
              </Note>
            ))}
            <Note n={ROMAN[4 + profiles.length]}>
              <a href={`mailto:${CONTACT_EMAIL}`} className={link}>
                Email <span aria-hidden="true">↗</span>
              </a>
            </Note>
          </nav>

          <ol
            aria-label="timeline"
            style={at(370, 745, { '--s': cqw(16), '--w': `${(300 / 1200) * 100}%` })}
            className={cn('m-0 mb-8 grid max-w-xs list-none grid-cols-3 border-t-2 border-current p-0 pt-1.5 min-[860px]:mb-0 min-[860px]:w-[var(--w)] min-[860px]:max-w-none min-[860px]:border-0 min-[860px]:p-0 min-[860px]:text-[length:var(--s)]', placed)}
          >
            {TIMELINE.map(({ year, label }) => (
              <li key={year} className="flex flex-col items-center leading-tight">
                <b className="font-bold">{year}</b>
                <span className="text-[0.85em]">{label}</span>
              </li>
            ))}
          </ol>

          <p
            style={at(36, 776, { '--s': cqw(16) })}
            className={cn('m-0 mb-3 text-base opacity-85 min-[860px]:mb-0 min-[860px]:whitespace-nowrap min-[860px]:text-[length:var(--s)]', placed)}
          >
            © 2026 Nguyễn Trọng Hiếu · made with care · Hà Nội <time>{time}</time>
          </p>
          <a
            href="#"
            style={at(1150, 774, { '--s': cqw(18) })}
            className={cn('block w-fit text-lg font-bold min-[860px]:-translate-x-full min-[860px]:whitespace-nowrap min-[860px]:text-[length:var(--s)]', placed, link)}
          >
            ↑ back to top
          </a>
        </div>
      </div>
    </footer>
  );
}
