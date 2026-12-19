import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { api } from '@/lib/api';
import { defaultIntro } from '@/content/default-intro';
import { experience } from '@/content/experience';
import { seedProjects } from '@/content/seed-projects';
import { resetProjectsCache } from '@/lib/use-projects';
import WorkReveal, { letterImages } from '../work-reveal';

vi.mock('@/lib/api', () => ({ api: { projects: { list: vi.fn() }, intro: { get: vi.fn() } } }));

beforeEach(() => {
  resetProjectsCache();
  vi.mocked(api.projects.list).mockResolvedValue(seedProjects);
  vi.mocked(api.intro.get).mockResolvedValue({ ...defaultIntro, updatedAt: '2026-12-17T00:00:00.000Z' });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('letterImages puts the carried photo on o', () => {
  expect(letterImages('/projects/aov-post-purchase-upsell.jpg', seedProjects, defaultIntro.slides)).toEqual([
    '/projects/aov-checkout-upsell.jpg', '/projects/aov-post-purchase-upsell.jpg',
    '/projects/avada-shop-sim.jpg', '/intro/reading.jpg',
  ]);
});

it('letterImages never repeats and pads with null', () => {
  expect(letterImages(null, [], [])).toEqual([null, null, null, null]);
  expect(letterImages('carry', [
    { ...seedProjects[0], image: 'carry' }, { ...seedProjects[0], image: 'unique' },
    { ...seedProjects[0], image: 'unique' }, { ...seedProjects[0], kind: 'personal', image: 'excluded' },
  ], [{ label: 'study', body: '', image: 'unique' }])).toEqual(['unique', 'carry', null, null]);
});

it('renders letters without a carry source', async () => {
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
