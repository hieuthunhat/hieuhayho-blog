import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { api } from '@/lib/api';
import { resetIntroCache } from '@/lib/use-intro';
import { defaultIntro } from '@/content/default-intro';
import { experience } from '@/content/experience';
import { seedProjects } from '@/content/seed-projects';
import { resetProjectsCache } from '@/lib/use-projects';
import WorkReveal, { printImages, stageLayout, stagePrints } from '../work-reveal';

vi.mock('@/lib/api', () => ({ api: { projects: { list: vi.fn() }, intro: { get: vi.fn() } } }));

beforeEach(() => {
  resetProjectsCache();
  resetIntroCache();
  vi.mocked(api.projects.list).mockClear();
  vi.mocked(api.intro.get).mockClear();
  vi.mocked(api.projects.list).mockResolvedValue(seedProjects);
  vi.mocked(api.intro.get).mockResolvedValue({ ...defaultIntro, updatedAt: '2026-12-17T00:00:00.000Z' });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const reduce = () => vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })));

// A 2d context that accepts every call: enough for the animated stage to stay animated.
const stubContext = () => new Proxy({}, {
  get: (_t, key) => (key === 'measureText' ? () => ({ width: 10 }) : () => {}),
  set: () => true,
}) as unknown as CanvasRenderingContext2D;

it('printImages puts the carried photo first and never repeats', () => {
  const items = printImages('/projects/aov-post-purchase-upsell.jpg', seedProjects, defaultIntro.slides);
  expect(items.map((item) => item.src)).toEqual([
    '/projects/aov-post-purchase-upsell.jpg', '/projects/aov-checkout-upsell.jpg',
    '/projects/avada-shop-sim.jpg', '/intro/reading.jpg',
  ]);
  expect(items[0].carried).toBe(true);
  expect(items.slice(1).every((item) => !item.carried)).toBe(true);
});

it('printImages drops what is missing', () => {
  expect(printImages(null, [], [])).toEqual([]);
  expect(printImages('carry', [
    { ...seedProjects[0], image: 'carry' }, { ...seedProjects[0], image: 'unique' },
    { ...seedProjects[0], image: 'unique' }, { ...seedProjects[0], kind: 'personal', image: 'excluded' },
  ], [{ label: 'study', body: '', image: 'unique' }]).map((item) => item.src)).toEqual(['carry', 'unique']);
});

it('labels a print with the project number and name', () => {
  const items = printImages(null, seedProjects, defaultIntro.slides);
  expect(items[1].label).toMatch(/^\d\d · /);
  expect(items[1].label).toContain(items[1].alt);
  expect(items[1].label).toBe('02 · AOV.ai Checkout Upsell');
  expect(items.at(-1)!.label).toMatch(/^— · /);
});

it('static view pins every print with a wax seal', async () => {
  reduce();
  const { container } = render(<WorkReveal />);
  await waitFor(() => expect(container.querySelectorAll('[data-work-prints] li').length).toBeGreaterThan(0));
  const prints = [...container.querySelectorAll('[data-work-prints] li')];
  prints.forEach((print) => {
    expect(print.querySelector('[data-testid="wax-seal"]')).not.toBeNull();
    expect(print.querySelector('img')!.getAttribute('alt')).not.toBe('');
  });
});

it('a broken print hides itself, seal and all', async () => {
  reduce();
  const { container } = render(<WorkReveal />);
  await waitFor(() => expect(container.querySelector('[data-work-prints] li img')).not.toBeNull());
  const first = container.querySelector('[data-work-prints] li')!;
  fireEvent.error(first.querySelector('img')!);
  expect(first).not.toBeVisible();
});

it('writes "work." in ink, never fills it with photos', () => {
  reduce();
  const { container } = render(<WorkReveal />);
  const word = container.querySelector('svg[data-work-word]')!;
  expect(word).toHaveAttribute('aria-hidden', 'true');
  expect(word.querySelectorAll('line').length).toBeGreaterThan(50);
  expect(word.querySelector('image, pattern')).toBeNull();
});

it('lets the page paper show through the section', () => {
  const { container } = render(<WorkReveal />);
  expect(container.querySelector('section#work')!.className.split(/\s+/)).not.toContain('bg-background');
});

it('keeps the experience drawing undrawn while the prints are on stage', () => {
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(stubContext());
  const { container } = render(<WorkReveal />);
  expect(container.querySelector('canvas')).not.toBeNull();
  expect(container.querySelector('svg.notebook-art')).not.toHaveAttribute('data-drawn');
});

it('renders without a carry source', async () => {
  render(<WorkReveal />);
  expect(document.querySelector('[data-carry-source]')).toBeNull();
  expect(screen.getByRole('heading', { level: 2, name: 'Work.' })).toBeVisible();
  await waitFor(() => expect(api.projects.list).toHaveBeenCalledTimes(1));
});

it('lists experience rows', async () => {
  render(<WorkReveal />);
  expect(screen.getByText('Avada Group · AOV.ai')).toBeInTheDocument();
  expect(screen.getByText('HANU')).toBeInTheDocument();
  expect(screen.getByText('2025 — 2026')).toBeInTheDocument();
  expect(screen.getByText('2022 — now')).toBeInTheDocument();
  // The Avada role spells out what the work covered, one point per line.
  const points = screen.getByRole('list', { name: 'NodeJS Developer at Avada Group · AOV.ai' });
  expect(points.querySelectorAll('li').length).toBeGreaterThanOrEqual(3);
  expect(points).toHaveTextContent(/database/);
  expect(points).toHaveTextContent(/support tickets/);
  await waitFor(() => expect(api.intro.get).toHaveBeenCalled());
});

it('reduced motion renders the final state', async () => {
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
  const { container } = render(<WorkReveal />);
  expect(screen.getByRole('heading', { level: 2, name: 'Work.' })).toBeVisible();
  expect(screen.getByText('Avada Group · AOV.ai')).toBeVisible();
  expect(screen.getByText('HANU')).toBeVisible();
  expect(container.querySelector('section')?.style.height).toBe('');
  expect(container.querySelector('canvas')).toBeNull();
  expect(container.querySelector('[data-work-carry]')).toBeNull();
  await waitFor(() => expect(api.intro.get).toHaveBeenCalled());
});

it('keeps the notebook art behind the experience rows in the static layout', async () => {
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
  const { container } = render(<WorkReveal />);
  const art = container.querySelector<SVGElement>('svg.notebook-art')!;
  // The static stage is its own stacking context and the drawing sits below its in-flow rows.
  expect(art.getAttribute('class')).toMatch(/(^|\s)-z-10(\s|$)/);
  expect(art.parentElement!.className).toMatch(/(^|\s)isolate(\s|$)/);
  expect(art.parentElement!.className).toMatch(/(^|\s)relative(\s|$)/);
  await waitFor(() => expect(api.intro.get).toHaveBeenCalled());
});

it('keeps the drawing clear of the rows: hidden below xl, the rows stopping short of it above', async () => {
  const { container } = render(<WorkReveal />);
  const art = container.querySelector<SVGElement>('svg.notebook-art')!;
  // A standalone token: Tailwind does not see a class glued to a template expression.
  expect(art.getAttribute('class')!.split(/\s+/)).toContain('max-xl:hidden');
  const rows = container.querySelector('[data-experience-row]')!.parentElement!;
  expect(rows.className.split(/\s+/).some((c) => c.startsWith('xl:pr-['))).toBe(true);
  await waitFor(() => expect(api.intro.get).toHaveBeenCalled());
});

it('keeps the HANU row in step with the study slide', () => {
  const hanu = experience.find(row => row.org === 'HANU')!;
  const study = defaultIntro.slides[1].body;
  expect(study).toContain(hanu.line);
  expect(hanu.points?.length).toBe(2);
  hanu.points!.forEach(point => expect(study).toContain(point));
});

it.each([[360, 616], [390, 780], [700, 616], [768, 960], [1024, 704], [1280, 616], [1440, 836], [1920, 1016]])('at %ix%i the prints stay clear of the word, of each other and of the section index', (width, height) => {
  const { box, prints } = stageLayout(width, height, 4);
  const overlaps = (a: { x: number; y: number; w: number; h: number }, b: typeof a) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  prints.forEach((print, i) => {
    expect(overlaps(print, box)).toBe(false);
    prints.slice(i + 1).forEach((other) => expect(overlaps(print, other)).toBe(false));
    expect(print.x).toBeGreaterThanOrEqual(width >= 1280 ? 160 : 0);
    expect(print.x + print.w).toBeLessThanOrEqual(width);
  });
});

it.each([[360, 616], [390, 780], [520, 616], [600, 672], [700, 616], [719, 616], [768, 960], [1024, 704], [1280, 616], [1440, 836]])('at %ix%i every print, seal included, stays inside the stage', (width, height) => {
  const { prints } = stageLayout(width, height, 4);
  prints.forEach((print) => {
    // The wax seal sits 20px above the print.
    expect(print.y - 20).toBeGreaterThanOrEqual(0);
    expect(print.y + print.h).toBeLessThanOrEqual(height);
  });
});

it('leaves a print whose picture failed out of the stage, and the carried photo with it', () => {
  const stage = document.createElement('div');
  stage.innerHTML = '<ul><li data-print="0" data-carried hidden></li><li data-print="1"></li><li data-print="2"></li></ul>';
  const { prints, carriedIndex } = stagePrints(stage);
  expect(prints.map((print) => print.dataset.print)).toEqual(['1', '2']);
  expect(carriedIndex).toBe(-1);
  stage.querySelector('li')!.hidden = false;
  expect(stagePrints(stage).carriedIndex).toBe(0);
});

it('the prints wait until the stage nears the screen', async () => {
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
  const { container } = render(<WorkReveal />);
  await waitFor(() => expect(container.querySelectorAll('[data-work-prints] img').length).toBeGreaterThan(0));
  for (const img of container.querySelectorAll('[data-work-prints] img')) expect(img).not.toHaveAttribute('src');
  vi.unstubAllGlobals();
});

it('the experience rows rise by transform, never by top: no layout per scroll frame', () => {
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(stubContext());
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: -2000, width: 400, height: 800, right: 400, bottom: 800 } as DOMRect);
  const { container } = render(<WorkReveal />);
  for (let i = 0; i < 5 && frames.length; i++) act(() => frames.shift()!(i * 16));
  const rows = container.querySelector<HTMLElement>('[data-experience-row]')!.parentElement!;
  expect(rows.style.top).toBe('');
  expect(rows.style.transform).toMatch(/^translateY\(-?[\d.]+px\)$/);
  vi.unstubAllGlobals();
});

it('the About photo flies to its print by transform: its place in the layout never moves', () => {
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(stubContext());
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 300, width: 400, height: 800, right: 400, bottom: 1100 } as DOMRect);
  const source = document.createElement('div');
  source.dataset.carrySource = '';
  source.dataset.carrySrc = '/intro/reading.jpg';
  document.body.append(source);
  const { container } = render(<WorkReveal />);
  for (let i = 0; i < 5 && frames.length; i++) act(() => frames.shift()!(i * 16));
  const overlay = container.querySelector<HTMLElement>('[data-work-carry]')!;
  expect(overlay.style.opacity).not.toBe('0');
  expect(overlay.style.left).toBe('');
  expect(overlay.style.top).toBe('');
  expect(overlay.style.transform).toMatch(/^translate\(/);
  source.remove();
  vi.unstubAllGlobals();
});

it('on a short phone the prints keep their places when the address bar shows or hides', () => {
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(stubContext());
  // The stage is at its 680px minimum; the small viewport (100svh) is 600px.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: -1500, width: 375, height: 680, right: 375, bottom: -820 } as DOMRect);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return this.hasAttribute('data-svh') ? 600 : 0;
  });
  const run = () => { for (let i = 0; i < 5 && frames.length; i++) act(() => frames.shift()!(i * 16)); };
  vi.stubGlobal('innerHeight', 600);
  const { container } = render(<WorkReveal />);
  run();
  const places = () => [...container.querySelectorAll<HTMLElement>('[data-print]')].map((print) => [print.style.width, print.style.transform]);
  const withBar = places();
  expect(withBar.length).toBeGreaterThan(0);
  vi.stubGlobal('innerHeight', 680);
  act(() => { window.dispatchEvent(new Event('resize')); });
  run();
  expect(places()).toEqual(withBar);
  vi.unstubAllGlobals();
});

