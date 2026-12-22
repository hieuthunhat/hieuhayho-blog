import { describe, expect, it } from 'vitest';

/*
 * One left margin on a phone (UI audit #20): the nav, the pages, home's chapters, the
 * Experience rows and the footer all start their text 24px in, so a column reads straight
 * down the screen. Wider screens keep their own margins (`sm:` and up).
 */
const sources = import.meta.glob<string>(
  [
    '/src/App.tsx',
    '/src/components/layout/{nav,footer}.tsx',
    '/src/components/home/{chapters,work-reveal}.tsx',
  ],
  { query: '?raw', import: 'default', eager: true }
);

// A horizontal padding or inset with no breakpoint before it is the phone's margin (0 is full bleed, not a margin).
const PHONE_MARGIN = /(?<=^|[\s'"`])(?:px|inset-x)-([1-9]\d*)(?=[\s'"`])/g;

describe('page gutter', () => {
  it('finds the sources', () => {
    expect(Object.keys(sources)).toHaveLength(5);
  });

  it('drops the page margin on a full-bleed page at every width', () => {
    // `sm:px-8` is emitted after `in-data-[layout=full]:p-0`, so only an important reset wins
    // over it: without one, home's dark intro had a 32px paper edge on each side above 640px.
    const main = /<main className="([^"]+)"/.exec(sources['/src/App.tsx'])?.[1].split(/\s+/) ?? [];
    expect(main).toContain('sm:px-8');
    expect(main).toContain('in-data-[layout=full]:p-0!');
  });

  it.each(Object.keys(sources).sort())('%s sets a 24px margin on a phone', (file) => {
    const margins = [...sources[file].matchAll(PHONE_MARGIN)].map((m) => m[0]);
    expect(margins.length).toBeGreaterThan(0);
    for (const m of margins) expect(m).toMatch(/-6$/);
  });
});
