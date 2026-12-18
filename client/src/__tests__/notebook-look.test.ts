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

// Old intro, deleted when the candle intro replaces it (plan Task 5).
const LEGACY = new Set(['/src/components/home/greeting-canvas.ts', '/src/components/home/greeting.tsx']);

// Not restyled yet: each plan task removes the files it restyles.
const PENDING = new Set([
  '/src/components/blog/markdown-content.tsx',
  '/src/components/blog/post-article.tsx',
  '/src/components/blog/post-card.tsx',
  '/src/components/blog/post-meta.tsx',
  '/src/components/home/about-card.tsx',
  '/src/components/home/chapters.tsx',
  '/src/components/home/contact-cta.tsx',
  '/src/components/home/greeting-canvas.ts',
  '/src/components/home/greeting.tsx',
  '/src/components/home/notebook-art.tsx',
  '/src/components/home/section-index.tsx',
  '/src/components/home/section-title.tsx',
  '/src/components/home/stat-count.ts',
  '/src/components/home/stay-connected.tsx',
  '/src/components/home/tools-card.tsx',
  '/src/components/home/work-grid.tsx',
  '/src/components/home/work-reveal.tsx',
  '/src/components/layout/footer.tsx',
  '/src/components/layout/nav.tsx',
  '/src/components/layout/page-header.tsx',
  '/src/components/layout/route-area.tsx',
  '/src/lib/notebook/draw.ts',
  '/src/lib/notebook/italian.ts',
  '/src/lib/notebook/rng.ts',
  '/src/lib/notebook/stages.ts',
  '/src/routes/blog-detail.tsx',
  '/src/routes/blogs.tsx',
  '/src/routes/contact.tsx',
  '/src/routes/home.tsx',
  '/src/routes/not-found.tsx',
]);

describe('notebook look', () => {
  it('finds the public sources', () => {
    expect(files.length).toBeGreaterThan(30);
  });

  it.each(files.filter((p) => !LEGACY.has(p)))('%s has no Vietnamese diacritics', (path) => {
    expect(sources[path]).not.toMatch(VIETNAMESE);
  });

  it.each(files.filter((p) => !LEGACY.has(p)))('%s loads none of the removed fonts', (path) => {
    expect(sources[path]).not.toMatch(OLD_FONTS);
  });

  it.each(files.filter((p) => !PENDING.has(p)))('%s has no blueprint colours', (path) => {
    expect(sources[path]).not.toMatch(BLUEPRINT);
  });
});
