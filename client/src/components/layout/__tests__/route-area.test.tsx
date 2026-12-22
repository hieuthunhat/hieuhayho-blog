import { act, render } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import RouteArea from '../route-area';

describe('RouteArea', () => {
  it('marks home full-bleed', () => {
    const { unmount } = render(<MemoryRouter initialEntries={['/']}><RouteArea /></MemoryRouter>);
    expect(document.documentElement.dataset.layout).toBe('full');
    unmount();
    expect(document.documentElement.dataset.layout).toBeUndefined();
    render(<MemoryRouter initialEntries={['/blogs']}><RouteArea /></MemoryRouter>);
    expect(document.documentElement.dataset.layout).toBeUndefined();
  });

  it('marks only home as the home page', () => {
    const { unmount } = render(<MemoryRouter initialEntries={['/']}><RouteArea /></MemoryRouter>);
    expect(document.documentElement.dataset.page).toBe('home');
    unmount();
    expect(document.documentElement.dataset.page).toBeUndefined();
    render(<MemoryRouter initialEntries={['/admin/posts/new']}><RouteArea /></MemoryRouter>);
    expect(document.documentElement.dataset.page).toBeUndefined();
  });

  it('flags admin routes on <html>', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/posts/new']}><RouteArea /></MemoryRouter>
    );
    expect(document.documentElement.dataset.area).toBe('admin');
    unmount();
    expect(document.documentElement.dataset.area).toBeUndefined();
    expect(document.documentElement.dataset.layout).toBeUndefined();
  });

  it('clears the flag on public routes', () => {
    document.documentElement.dataset.area = 'admin';
    document.documentElement.dataset.layout = 'full';
    render(<MemoryRouter initialEntries={['/blogs']}><RouteArea /></MemoryRouter>);
    expect(document.documentElement.dataset.area).toBeUndefined();
    expect(document.documentElement.dataset.layout).toBeUndefined();
  });

  it('marks editor routes full-screen', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/posts/new']}><RouteArea /></MemoryRouter>
    );
    expect(document.documentElement.dataset.layout).toBe('full');
    unmount();
    render(<MemoryRouter initialEntries={['/admin']}><RouteArea /></MemoryRouter>);
    expect(document.documentElement.dataset.area).toBe('admin');
    expect(document.documentElement.dataset.layout).toBeUndefined();
  });

  it('starts each new page at the top', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    let go: ReturnType<typeof useNavigate> = () => {};
    function Grab() { go = useNavigate(); return null; }
    render(<MemoryRouter initialEntries={['/']}><RouteArea /><Grab /></MemoryRouter>);
    scrollTo.mockClear();
    act(() => { go('/contact'); });
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' });
    scrollTo.mockClear();
    act(() => { go('/#work'); });
    expect(scrollTo).not.toHaveBeenCalled();
    scrollTo.mockRestore();
  });

  it('scrolls a hash link to its section once the page is there', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const target = document.createElement('section');
    target.id = 'chapter-work';
    target.scrollIntoView = vi.fn();
    document.body.appendChild(target);
    let go: ReturnType<typeof useNavigate> = () => {};
    function Grab() { go = useNavigate(); return null; }
    render(<MemoryRouter initialEntries={['/blogs']}><RouteArea /><Grab /></MemoryRouter>);
    act(() => { go('/#chapter-work'); });
    expect(target.scrollIntoView).toHaveBeenCalled();
    target.remove();
    scrollTo.mockRestore();
  });

  it('puts the reader back where they were on Back', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    let go: ReturnType<typeof useNavigate> = () => {};
    function Grab() { go = useNavigate(); return null; }
    render(<MemoryRouter initialEntries={['/']}><RouteArea /><Grab /></MemoryRouter>);
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 9000 });
    window.dispatchEvent(new Event('scroll'));
    act(() => { go('/blogs'); });
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    scrollTo.mockClear();
    act(() => { go(-1); });
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 9000, left: 0, behavior: 'instant' });
    scrollTo.mockRestore();
  });

  it('a scroll that lands as the next page opens is not saved as the offset of the last page', () => {
    // The new page's own scroll to the top (or the browser clamping a shorter page) fires
    // before the last page has let go of its listeners.
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(((options: ScrollToOptions) => {
      Object.defineProperty(window, 'scrollY', { configurable: true, value: options.top });
      window.dispatchEvent(new Event('scroll'));
    }) as typeof window.scrollTo);
    let go: ReturnType<typeof useNavigate> = () => {};
    function Grab() { go = useNavigate(); return null; }
    render(<MemoryRouter initialEntries={['/']}><RouteArea /><Grab /></MemoryRouter>);
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 9000 });
    window.dispatchEvent(new Event('scroll'));
    act(() => { go('/blogs'); });
    expect(window.scrollY).toBe(0);
    act(() => { go(-1); });
    expect(window.scrollY).toBe(9000);
    scrollTo.mockRestore();
  });

  it('marks the first frames of a page as an arrival, so the nav does not animate into its place', () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    let go: ReturnType<typeof useNavigate> = () => {};
    function Grab() { go = useNavigate(); return null; }
    render(<MemoryRouter initialEntries={['/blogs']}><RouteArea /><Grab /></MemoryRouter>);
    const flush = () => { const run = frames.splice(0); for (const cb of run) cb(0); };
    expect(document.documentElement.dataset.arriving).toBe('');
    flush(); flush();
    expect(document.documentElement.dataset.arriving).toBeUndefined();
    act(() => { go('/'); });
    expect(document.documentElement.dataset.arriving).toBe('');
    flush(); flush();
    expect(document.documentElement.dataset.arriving).toBeUndefined();
    vi.unstubAllGlobals();
  });
});
