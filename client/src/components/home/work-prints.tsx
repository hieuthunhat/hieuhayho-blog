import { useState } from 'react';
import WaxSeal from '@/components/blog/wax-seal';
import NearImage from '@/components/ui/near-image';

/** One project photo pinned beside "work.": its picture, what it shows, and its handwritten label. */
export type PrintItem = { src: string; alt: string; label: string; carried: boolean };

/** Each print sits a little crooked, as if pressed down by hand. */
export const PRINT_TILTS = [-4, 3, -2, 5];

/**
 * The prints of the Work section (spec 2026-12-19-work-prints-and-page-drawings): photos on a
 * paper border, each sealed to the page with the same red wax as the About photo.
 *
 * `stage`: absolutely placed; work-reveal.tsx moves them with the scroll (`data-print`, `data-seal`).
 * `static`: a plain row under the word, for reduced motion and when there is no canvas.
 * A print whose picture fails to load hides, seal and all, and gives up its spot on the stage.
 */
export default function WorkPrints({ items, layout }: { items: PrintItem[]; layout: 'stage' | 'static' }): JSX.Element | null {
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  if (!items.length) return null;
  const stage = layout === 'stage';
  return (
    <ul
      data-work-prints
      aria-label="Project photos"
      className={stage ? 'pointer-events-none absolute inset-0' : 'mx-auto mb-14 grid max-w-[1050px] grid-cols-2 gap-x-6 gap-y-10 pt-6 md:grid-cols-4'}
    >
      {items.map((item, index) => (
        <li
          key={item.src}
          data-print={index}
          data-carried={item.carried || undefined}
          hidden={failed.has(item.src) || undefined}
          className={stage ? 'absolute top-0 left-0 opacity-0 will-change-transform' : 'relative'}
          style={stage ? undefined : { transform: `rotate(${PRINT_TILTS[index % PRINT_TILTS.length]}deg)` }}
        >
          <figure className="relative m-0 rounded-[2px] bg-card p-2 pb-1.5 shadow-[0_1px_2px_rgb(58_36_16/0.14),0_14px_26px_-12px_rgb(58_36_16/0.45)]">
            <NearImage
              src={item.src}
              alt={item.alt}
              decoding="async"
              onError={() => setFailed((prev) => new Set(prev).add(item.src))}
              className="aspect-[4/3] w-full object-cover"
            />
            <figcaption className="mt-1.5 truncate text-center text-xs text-ink/80">{item.label}</figcaption>
            <span data-seal className="absolute -top-5 left-1/2 block size-10 -translate-x-1/2">
              <WaxSeal className="size-full -rotate-6 drop-shadow-[0_2px_2px_rgb(40_14_6/0.45)]" />
            </span>
          </figure>
        </li>
      ))}
    </ul>
  );
}
