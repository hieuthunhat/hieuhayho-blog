import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { resetProjectsCache } from '@/lib/use-projects';
import { resetIntroCache } from '@/lib/use-intro';
import { getSound } from '@/lib/sound';
import Home from '../home';

vi.mock('@/lib/api', () => ({
  api: {
    intro: { get: vi.fn().mockResolvedValue(null) },
    projects: { list: vi.fn().mockResolvedValue([]) },
  },
}));

beforeEach(() => {
  resetProjectsCache();
  resetIntroCache();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  vi.stubGlobal('matchMedia', vi.fn(() => ({
    matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  })));
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('home renders the sequence in order', async () => {
  const { container } = render(<MemoryRouter><Home /></MemoryRouter>);
  await screen.findByRole('tab', { name: /About me/ });
  const ids = ['hello', 'about', 'work', 'chapter-work', 'chapter-stack'];
  const sections = ids.map(id => container.querySelector(`#${id}`));
  sections.forEach(section => expect(section).toBeInTheDocument());
  sections.slice(1).forEach((section, index) => {
    expect(sections[index]!.compareDocumentPosition(section!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  expect(container.querySelectorAll('h1')).toHaveLength(1);
  expect(container.querySelectorAll('[id="work"]')).toHaveLength(1);
  const index = screen.getByRole('navigation', { name: 'sections' });
  expect([...index.querySelectorAll('a')].map((a) => a.textContent))
    .toEqual(['02About', '03Experience', '04Work', '05Stack', '06Contact']);
  const links = [...index.querySelectorAll('a')];
  for (const link of links.slice(0, -1)) {
    expect(container.querySelector(link.getAttribute('href')!)).not.toBeNull();
  }
  // Contact is the site footer's sheet, not a home chapter.
  expect(links.at(-1)).toHaveAttribute('href', '#site-contact');
  expect(container.querySelector('#chapter-contact')).toBeNull();
});

it('plays the page-shift sound when the reader moves to another section', async () => {
  const observers: { cb: IntersectionObserverCallback; els: Element[] }[] = [];
  vi.stubGlobal('IntersectionObserver', class {
    els: Element[] = [];
    constructor(cb: IntersectionObserverCallback) { observers.push({ cb, els: this.els }); }
    observe(el: Element) { this.els.push(el); }
    unobserve() {}
    disconnect() {}
  });
  const play = vi.spyOn(getSound(), 'play');
  render(<MemoryRouter><Home /></MemoryRouter>);
  await screen.findByRole('tab', { name: /About me/ });
  const into = (id: string) => act(() => {
    const el = document.getElementById(id)!;
    for (const o of observers) {
      if (o.els.includes(el)) o.cb([{ isIntersecting: true, target: el } as unknown as IntersectionObserverEntry], {} as IntersectionObserver);
    }
  });

  into('about');
  expect(play).not.toHaveBeenCalledWith('shift');
  into('work');
  expect(play).toHaveBeenCalledWith('shift');
});
