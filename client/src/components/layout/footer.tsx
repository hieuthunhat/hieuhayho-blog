import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CONTACT_EMAIL, socials } from '@/content/socials';
import { hanoiTime } from '@/lib/hanoi-time';
import { cn } from '@/lib/utils';

const chapters = [
  ['#xin-chao', '01 xin chào'],
  ['#about', '02 about'],
  ['#work', '03 work'],
  ['#chapter-stack', '04 stack'],
  ['#chapter-contact', '05 contact'],
] as const;

const columnClass = 'flex flex-col items-start gap-2.5 text-sm';
const headingClass = 'mb-1 font-mono text-xs tracking-[0.08em] text-blue-200/55';
const linkClass = 'hover:text-white hover:underline underline-offset-4 focus-visible:outline-offset-4';

export default function Footer() {
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const [time, setTime] = useState(() => hanoiTime(new Date()));

  useEffect(() => {
    const interval = window.setInterval(() => setTime(hanoiTime(new Date())), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <footer className="overflow-hidden border-t border-blue-300/20 bg-[#172554] text-blue-100">
      <div className="mx-auto max-w-7xl px-8 pt-12 min-[560px]:pt-16">
        <div
          className={cn(
            'grid grid-cols-2 gap-x-5 gap-y-7 min-[560px]:gap-8',
            isHome
              ? 'min-[860px]:grid-cols-[1.6fr_1fr_1fr_1fr]'
              : 'min-[860px]:grid-cols-[1.6fr_1fr_1fr]'
          )}
        >
          <div className="col-span-2 min-[860px]:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2.5 font-semibold text-white">
              <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-primary">H</span>
              hieu.dev
            </Link>
            <p className="mb-[18px] mt-3.5 max-w-[300px] text-sm leading-relaxed text-blue-100/75">
              Nguyễn Trọng Hiếu — software engineer in Hà Nội, building web products end to end.
            </p>
            <a href="#" className={cn('font-mono text-xs text-blue-300', linkClass)}>
              back to top ↑
            </a>
          </div>
          <nav aria-label="pages" className={columnClass}>
            <p className={headingClass}>pages</p>
            <Link to="/" className={linkClass}>home</Link>
            <span className="text-blue-100/45" title="coming later">
              projects{' '}
              <span className="ml-1.5 rounded-full border border-blue-300/35 px-1.5 py-px font-mono text-[10px] text-blue-300">
                soon
              </span>
            </span>
            <Link to="/blogs" className={linkClass}>blog</Link>
            <Link to="/contact" className={linkClass}>contact</Link>
          </nav>
          {isHome && (
            <nav aria-label="on this page" className={columnClass}>
              <p className={headingClass}>on this page</p>
              {chapters.map(([href, label]) => (
                <a key={href} href={href} className={linkClass}>{label}</a>
              ))}
            </nav>
          )}
          <nav aria-label="elsewhere" className={columnClass}>
            <p className={headingClass}>elsewhere</p>
            {socials.filter((social) => !social.href.startsWith('mailto:')).map((social) => (
              <a key={social.label} href={social.href} target="_blank" rel="noreferrer" className={linkClass}>
                {social.label} <span aria-hidden="true">↗</span>
              </a>
            ))}
            <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>
              Email <span aria-hidden="true">↗</span>
            </a>
          </nav>
        </div>
        <div
          aria-hidden="true"
          className="-mb-[0.22em] mt-14 select-none whitespace-nowrap text-[clamp(64px,17vw,220px)] font-extrabold leading-none tracking-[-0.045em] text-blue-300/10"
        >
          hieu<span className="text-primary">.</span>dev
        </div>
        <div className="relative flex flex-col justify-between gap-1.5 border-t border-blue-300/20 bg-[#172554] pb-8 pt-[18px] font-mono text-xs text-blue-200/60 min-[560px]:flex-row min-[560px]:gap-4">
          <span>© 2026 Nguyễn Trọng Hiếu · made with care</span>
          <span>vol. 01 · Hà Nội {time}</span>
        </div>
      </div>
    </footer>
  );
}
