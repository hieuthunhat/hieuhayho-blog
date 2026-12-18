import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export type IndexItem = { id: string; number: string; label: string };

/**
 * The home page's left-edge index, from the about card to the contact sheet. It hides while the
 * greeting plays (`data-home-intro`), and once the last section reaches the top it scrolls away
 * with that section. `onActiveChange` hears each move to another section (not the first one).
 */
export default function SectionIndex({ items, onActiveChange }: { items: IndexItem[]; onActiveChange?: (id: string) => void }) {
  const [active, setActive] = useState<string | undefined>(undefined);
  const ref = useRef<HTMLElement>(null);
  const previous = useRef<string | undefined>(undefined);
  const onChange = useRef(onActiveChange);
  onChange.current = onActiveChange;

  useEffect(() => {
    if (active === undefined) return;
    if (previous.current !== undefined && previous.current !== active) onChange.current?.(active);
    previous.current = active;
  }, [active]);

  // The section crossing the middle of the viewport is the active one.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: '-50% 0px -50% 0px' }
    );
    for (const item of items) {
      const el = document.getElementById(item.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [items]);

  // Pin to the last section once its top passes under the nav.
  useEffect(() => {
    const last = items.at(-1)?.id;
    let frame: number | null = null;
    const place = () => {
      frame = null;
      const top = last ? document.getElementById(last)?.getBoundingClientRect().top : undefined;
      if (ref.current) ref.current.style.translate = `0 ${top === undefined ? 0 : Math.min(0, top - 64)}px`;
    };
    const schedule = () => {
      if (frame === null) frame = requestAnimationFrame(place);
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    schedule();
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [items]);

  return (
    <nav
      ref={ref}
      aria-label="sections"
      className="fixed left-6 top-[40vh] z-30 hidden transition-opacity duration-500 xl:block in-data-[home-intro]:pointer-events-none in-data-[home-intro]:opacity-0"
    >
      <ol className="flex flex-col gap-2.5 text-sm">
        {items.map((item) => {
          const on = item.id === active;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={on ? 'true' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth' });
                }}
                className={cn(
                  'group flex items-center gap-2 text-ink/50 transition-colors duration-500 hover:text-ink',
                  on && 'text-sanguine hover:text-sanguine'
                )}
              >
                <span className="tabular-nums">{item.number}</span>
                <span className={cn('h-px bg-current transition-all duration-500', on ? 'w-6' : 'w-2 group-hover:w-4')} />
                {/* Under 1400px the labels would run into the full-bleed cards; show them on hover. */}
                <span className="hidden group-hover:inline min-[1400px]:inline">{item.label}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
