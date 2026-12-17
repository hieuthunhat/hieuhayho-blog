import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { resetProjectsCache } from '@/lib/use-projects';
import Home from '../home';

vi.mock('@/lib/api', () => ({
  api: {
    intro: { get: vi.fn().mockResolvedValue(null) },
    projects: { list: vi.fn().mockResolvedValue([]) },
  },
}));

beforeEach(() => {
  resetProjectsCache();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  vi.stubGlobal('matchMedia', vi.fn(() => ({
    matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  })));
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('home renders the sequence in order', async () => {
  const { container } = render(<MemoryRouter><Home /></MemoryRouter>);
  await screen.findByRole('tab', { name: /about me/ });
  const ids = ['xin-chao', 'about', 'work', 'chapter-work', 'chapter-stack', 'chapter-contact'];
  const sections = ids.map(id => container.querySelector(`#${id}`));
  sections.forEach(section => expect(section).toBeInTheDocument());
  sections.slice(1).forEach((section, index) => {
    expect(sections[index]!.compareDocumentPosition(section!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  expect(container.querySelectorAll('h1')).toHaveLength(1);
  expect(container.querySelectorAll('[id="work"]')).toHaveLength(1);
  const index = screen.getByRole('navigation', { name: 'sections' });
  expect([...index.querySelectorAll('a')].map((a) => a.textContent))
    .toEqual(['02about', '03experience', '04work', '05stack', '06contact']);
  for (const link of index.querySelectorAll('a')) {
    expect(container.querySelector(link.getAttribute('href')!)).not.toBeNull();
  }
});
