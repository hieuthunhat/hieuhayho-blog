import { afterEach, describe, expect, it } from 'vitest';
import html from '../../index.html?raw';
import css from '../globals.css?raw';

/** The inline script in index.html's head, run as the browser would before the app loads. */
function runBoot(path: string, reducedMotion = false): void {
  const script = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1];
  expect(script, 'index.html has an inline boot script').toBeTruthy();
  window.history.replaceState(null, '', path);
  const matchMedia = (query: string) => ({ matches: reducedMotion && query.includes('reduce'), media: query }) as MediaQueryList;
  new Function('matchMedia', script!)(matchMedia);
}

afterEach(() => {
  delete document.documentElement.dataset.boot;
  window.history.replaceState(null, '', '/');
});

describe('first paint', () => {
  it('starts home dark, as the intro does, before the app has loaded', () => {
    runBoot('/');
    expect(document.documentElement.dataset.boot).toBe('dark');
    // The dark covers the paper layer too, not only the page colour.
    expect(css).toMatch(/html\[data-boot='dark'\][^{]*body::before/);
  });

  it('leaves other pages, and home without motion, on paper', () => {
    runBoot('/blogs');
    expect(document.documentElement.dataset.boot).toBeUndefined();
    runBoot('/', true);
    expect(document.documentElement.dataset.boot).toBeUndefined();
  });

  it('fetches the faces the first screen is set in alongside the app, not after it', () => {
    for (const face of ['tangerine-latin-700-normal', 'kalam-latin-300-normal', 'kalam-latin-400-normal', 'kalam-latin-700-normal']) {
      expect(html).toMatch(new RegExp(`<link rel="preload" as="font" type="font/woff2" crossorigin href="[^"]*${face}\\.woff2"`));
    }
  });
});
