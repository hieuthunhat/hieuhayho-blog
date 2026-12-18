import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { CONTACT_EMAIL, socials } from '@/content/socials';
import { hanoiTime } from '@/lib/hanoi-time';

export default function ContactCTA() {
  const [time, setTime] = useState(() => hanoiTime(new Date()));

  useEffect(() => {
    const interval = window.setInterval(() => setTime(hanoiTime(new Date())), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="grid items-start gap-7 min-[721px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] min-[721px]:gap-10">
      <div className="min-w-0">
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="inline-flex max-w-full items-baseline gap-2.5 border-b border-sepia/30 pb-1.5 text-[clamp(20px,3vw,34px)] font-medium tracking-[-0.02em] break-all transition-colors hover:border-sanguine hover:text-sanguine"
        >
          {CONTACT_EMAIL}
          <span aria-hidden="true" className="text-[0.7em] text-sanguine">↗</span>
        </a>
        <ul className="mt-7 border-t border-sepia/20">
          {/* The address itself is the big link above, so the list skips the mail row. */}
          {socials.filter(({ href }) => !href.startsWith('mailto:')).map(({ label, handle, href }) => (
            <li key={label}>
              <a
                href={href}
                aria-label={label}
                target={href.startsWith('https://') ? '_blank' : undefined}
                rel={href.startsWith('https://') ? 'noreferrer' : undefined}
                className="grid grid-cols-[84px_minmax(0,1fr)_auto] gap-4 border-b border-sepia/20 py-3.5 text-sepia/85 transition-[padding,color] duration-300 hover:pl-2.5 hover:text-sanguine motion-reduce:transition-none min-[721px]:grid-cols-[110px_minmax(0,1fr)_auto]"
              >
                <span className="self-center font-mono text-xs tracking-[0.06em] text-sepia/60">{label}</span>
                <span className="break-words [overflow-wrap:anywhere]">{handle}</span>
                <span aria-hidden="true" className="text-sanguine">↗</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <aside>
        <Card className="border border-sepia/20 bg-[#f6ead0]/90 backdrop-blur-[2px] text-sepia ring-0">
          <CardContent>
            <p className="text-base font-medium">or write it here</p>
            <p className="mt-1.5 mb-5 text-sm leading-[1.55] text-sepia/70">
              A short form — name, email, message. It lands in my inbox.
            </p>
            <Link
              to="/contact"
              className="inline-block rounded-lg bg-sepia px-4 py-2.5 text-sm font-medium text-[#f3e6c8] transition-colors hover:bg-sanguine"
            >
              open the contact form →
            </Link>
            <p className="mt-5 flex flex-wrap items-center gap-2 font-mono text-xs text-sepia/60">
              <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-green-400 shadow-[0_0_0_3px_rgba(74,222,128,0.2)]" />
              Hà Nội · GMT+7 · <time>{time}</time>
            </p>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
