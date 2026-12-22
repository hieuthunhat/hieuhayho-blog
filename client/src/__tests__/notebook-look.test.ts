import { describe, expect, it } from 'vitest';

/*
 * The notebook site's look, enforced on every public source (spec 2026-12-19-notebook-site-design.md):
 * English-only copy (names without diacritics; Italian Latin-1 accents allowed), none of the
 * removed fonts, and no blueprint blue or white cards once a file has been restyled.
 */
const sources = import.meta.glob<string>(
  [
    '/src/components/{home,layout,blog}/*.{ts,tsx}',
    '/src/routes/*.tsx',
    '/src/content/*.{ts,tsx}',
    '/src/lib/notebook/*.ts',
    '/src/lib/sound.ts',
    '/src/globals.css',
  ],
  { query: '?raw', import: 'default', eager: true }
);
const files = Object.keys(sources).sort();

const VIETNAMESE = /[ăđơưĂĐƠƯ\u1EA0-\u1EF9]/;
const BLUEPRINT = /\bblue-\d|#2563eb|#60a5fa|#1d4ed8|#3552a8|#172554|\bbg-white\b/i;
const OLD_FONTS = /Geist|Cormorant|Dancing Script|Italianno/;
// Secondary text comes in two tiers (UI audit #21), `text-soft` and `text-faint`, not a shade per element.
const ADHOC_SHADE = /\btext-(?:ink|sepia|current)\/\d+|\btext-muted-foreground\b/;

// Not restyled yet: each plan task removed the files it restyled; the site is done, so none are left.
const PENDING = new Set<string>([]);

describe('notebook look', () => {
  it('finds the public sources', () => {
    expect(files.length).toBeGreaterThan(30);
  });

  it.each(files)('%s has no Vietnamese diacritics', (path) => {
    expect(sources[path]).not.toMatch(VIETNAMESE);
  });

  it.each(files)('%s loads none of the removed fonts', (path) => {
    expect(sources[path]).not.toMatch(OLD_FONTS);
  });

  it('every public source is restyled', () => {
    expect([...PENDING]).toEqual([]);
  });

  it.each(files.filter((p) => !PENDING.has(p)))('%s has no blueprint colours', (path) => {
    expect(sources[path]).not.toMatch(BLUEPRINT);
  });

  it.each(files.filter((p) => !p.endsWith('.css')))('%s shades secondary text with text-soft or text-faint only', (path) => {
    expect(sources[path]).not.toMatch(ADHOC_SHADE);
  });

  it('defines the two tiers from the text colour, both readable on paper (4.5:1 needs 70% ink)', () => {
    const css = sources['/src/globals.css'];
    expect(css).toMatch(/@utility text-soft\s*\{\s*color: color-mix\(in srgb, currentColor 80%, transparent\);/);
    expect(css).toMatch(/@utility text-faint\s*\{\s*color: color-mix\(in srgb, currentColor 70%, transparent\);/);
  });
});
