import { act, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import SectionIndex, { type IndexItem } from '@/components/home/section-index';

const items: IndexItem[] = [
  { id: 'about', number: '02', label: 'about' },
  { id: 'work', number: '03', label: 'experience' },
  { id: 'chapter-contact', number: '06', label: 'contact' },
];

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

it('lists the sections in order with in-page links, none current until one is in view', () => {
  render(<SectionIndex items={items} />);
  const links = within(screen.getByRole('navigation', { name: 'sections' })).getAllByRole('link');
  expect(links.map((a) => a.getAttribute('href'))).toEqual(['#about', '#work', '#chapter-contact']);
  expect(links.map((a) => a.textContent)).toEqual(['02about', '03experience', '06contact']);
  for (const a of links) expect(a).not.toHaveAttribute('aria-current');
});

it('scrolls away with the last section instead of riding onto the footer', () => {
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  const last = document.createElement('section');
  last.id = 'chapter-contact';
  document.body.append(last);
  const rect = vi.spyOn(last, 'getBoundingClientRect');

  rect.mockReturnValue({ top: 300 } as DOMRect);
  render(<SectionIndex items={items} />);
  const nav = screen.getByRole('navigation', { name: 'sections' });
  act(() => frames.shift()!(0));
  expect(nav.style.translate).toBe('0 0px');

  // Contact's top has passed 40px above the nav's bottom edge (64px): the index moves up 40px.
  rect.mockReturnValue({ top: 24 } as DOMRect);
  act(() => {
    window.dispatchEvent(new Event('scroll'));
    frames.shift()!(16);
  });
  expect(nav.style.translate).toBe('0 -40px');
});
