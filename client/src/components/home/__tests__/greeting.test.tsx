import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { defaultIntro } from '@/content/default-intro';
import { api } from '@/lib/api';
import type { Intro } from '@/lib/types';
import Greeting from '../greeting';

vi.mock('@/lib/api', () => ({ api: { intro: { get: vi.fn().mockResolvedValue(null) } } }));

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Greeting', () => {
  it('has one h1 with the greeting name', () => {
    render(<Greeting />);
    expect(screen.getByRole('heading', { level: 1, name: "xin chào — I'm Hieu, a Software Engineer" })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('renders the about card', async () => {
    render(<Greeting />);
    expect(await screen.findByText(defaultIntro.slides[0].label)).toBeVisible();
  });

  it('reduced motion renders the final state', async () => {
    vi.stubGlobal('matchMedia', vi.fn((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })));
    const { container } = render(<Greeting />);
    expect(container.querySelector('canvas')).toBeNull();
    expect(screen.queryByText('booting hieu.dev')).toBeNull();
    expect(container.querySelector<HTMLElement>('#xin-chao')?.style.height).toBe('');
    expect(await screen.findByText(defaultIntro.slides[0].label)).toBeVisible();
    expect(document.documentElement.dataset.pageTone).toBeUndefined();
    expect(document.documentElement.dataset.homeIntro).toBeUndefined();
  });

  it('works without canvas support', async () => {
    const { container } = render(<Greeting />);
    expect(await screen.findByText(defaultIntro.slides[0].label)).toBeVisible();
    expect(container.querySelector('canvas')).toBeNull();
    expect(container.querySelector<HTMLElement>('#xin-chao')?.style.height).toBe('');
    expect(screen.getByText('chào.')).toBeVisible();
  });

  it('greeting clears page tone on unmount', () => {
    const { unmount } = render(<Greeting />);
    unmount();
    expect(document.documentElement.dataset.pageTone).toBeUndefined();
  });
});

// Keep the real AboutCard contract, but isolate scroll input and canvas drawing.
import * as scrollStage from '@/lib/scroll-stage';
import * as greetingCanvas from '../greeting-canvas';
import * as bootSound from '@/lib/boot-sound';

// Drive requestAnimationFrame by hand: frame(ms) runs the queued callbacks at that time.
function manualFrames() {
  let queue: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { queue.push(cb); return queue.length; });
  vi.stubGlobal('cancelAnimationFrame', () => { queue = []; });
  return (ms: number) => act(() => { const run = queue; queue = []; run.forEach((cb) => cb(ms)); });
}

describe('animated greeting timeline', () => {
  beforeEach(() => {
    bootSound.bootSession.done = false;
    bootSound.bootSession.lang = 'vi';
    vi.spyOn(greetingCanvas, 'createGreetingCanvas').mockReturnValue({ draw: vi.fn(), resize: vi.fn() });
  });

  it('sets the dark tone before sp .6 and clears it on paper and unmount', () => {
    const progress = vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const { rerender, unmount, container } = render(<Greeting />);
    expect(document.documentElement.dataset.pageTone).toBe('dark');
    expect(container.querySelector('canvas')).not.toBeNull();
    progress.mockReturnValue(0.24);
    rerender(<Greeting />);
    expect(document.documentElement.dataset.pageTone).toBeUndefined();
    progress.mockReturnValue(0.2);
    rerender(<Greeting />);
    expect(document.documentElement.dataset.pageTone).toBe('dark');
    unmount();
    expect(document.documentElement.dataset.pageTone).toBeUndefined();
  });

  it('hides the nav and section index until the about card lands, and clears on unmount', () => {
    const progress = vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const { rerender, unmount } = render(<Greeting />);
    expect(document.documentElement.dataset.homeIntro).toBe('');
    progress.mockReturnValue(0.4 * 0.62);
    rerender(<Greeting />);
    expect(document.documentElement.dataset.homeIntro).toBeUndefined();
    progress.mockReturnValue(0.1);
    rerender(<Greeting />);
    expect(document.documentElement.dataset.homeIntro).toBe('');
    unmount();
    expect(document.documentElement.dataset.homeIntro).toBeUndefined();
  });

  it('fills the boot bar, then offers Vie and Eng; Eng plays the sound and draws hello', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const play = vi.fn();
    vi.spyOn(bootSound, 'createBootSound').mockReturnValue({ play });
    const frame = manualFrames();
    render(<Greeting />);
    const create = vi.mocked(greetingCanvas.createGreetingCanvas);
    const draw = create.mock.results[0].value.draw;
    frame(0); frame(1000);
    expect(screen.getByText('booting hieu.dev')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Eng' })).toBeNull();
    frame(2000);
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Vie' })).toBeInTheDocument();
    expect(screen.queryByText('press any key')).toBeNull();
    // Shortcuts, Tab and other letters are not a choice; the word waits.
    fireEvent.keyDown(window, { key: 'r', metaKey: true });
    fireEvent.keyDown(window, { key: 'Tab' });
    fireEvent.keyDown(window, { key: 'x' });
    fireEvent.pointerDown(window);
    frame(2500);
    expect(play).not.toHaveBeenCalled();
    expect(draw).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Eng' }));
    expect(play).toHaveBeenCalledTimes(1);
    expect(bootSound.bootSession.lang).toBe('en');
    expect(create.mock.lastCall![1]).toEqual({ word: 'hello' });
    expect(screen.getByRole('heading', { level: 1, name: "hello — I'm Hieu, a Software Engineer" })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Eng' })).toBeNull();
    frame(2600); frame(3000); frame(3100);
    expect(screen.queryByText('booting hieu.dev')).toBeNull();
    // The word starts from the top of its timeline once the bar has faded.
    expect(draw).toHaveBeenCalled();
    expect(draw.mock.calls[0][0]).toBeLessThan(0.5);
    expect(draw.mock.calls[0][1]).toBe(0);
    expect(bootSound.bootSession.done).toBe(true);
  });

  it('ignores presses before the bar is full', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const play = vi.fn();
    vi.spyOn(bootSound, 'createBootSound').mockReturnValue({ play });
    const frame = manualFrames();
    render(<Greeting />);
    frame(0); frame(500);
    fireEvent.pointerDown(window);
    fireEvent.keyDown(window, { key: 'v' });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(play).not.toHaveBeenCalled();
    frame(1900); frame(2300);
    expect(play).not.toHaveBeenCalled();
    expect(screen.getByText('booting hieu.dev')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Eng' })).toBeInTheDocument();
  });

  it('puts keyboard focus on the choice once the bar is full; arrows move it, Enter picks', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const play = vi.fn();
    vi.spyOn(bootSound, 'createBootSound').mockReturnValue({ play });
    const frame = manualFrames();
    render(<Greeting />);
    frame(0); frame(2000);
    const vie = screen.getByRole('button', { name: 'Vie' });
    const eng = screen.getByRole('button', { name: 'Eng' });
    expect(vie).toHaveFocus();
    fireEvent.keyDown(vie, { key: 'ArrowRight' });
    expect(eng).toHaveFocus();
    fireEvent.keyDown(eng, { key: 'ArrowLeft' });
    expect(vie).toHaveFocus();
    fireEvent.keyDown(vie, { key: 'ArrowRight' });
    // A native button turns Enter into a click.
    fireEvent.click(eng);
    expect(play).toHaveBeenCalledTimes(1);
    expect(bootSound.bootSession.lang).toBe('en');
  });

  it('leaves focus alone when the visitor is already on something', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    vi.spyOn(bootSound, 'createBootSound').mockReturnValue({ play: vi.fn() });
    const frame = manualFrames();
    const outside = document.createElement('a');
    outside.href = '#x';
    document.body.append(outside);
    render(<Greeting />);
    outside.focus();
    frame(0); frame(2000);
    expect(outside).toHaveFocus();
    outside.remove();
  });

  it('picks a language with the V and E keys once the bar is full', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const play = vi.fn();
    vi.spyOn(bootSound, 'createBootSound').mockReturnValue({ play });
    const frame = manualFrames();
    render(<Greeting />);
    frame(0); frame(2000);
    fireEvent.keyDown(window, { key: 'E' });
    expect(play).toHaveBeenCalledTimes(1);
    expect(bootSound.bootSession.lang).toBe('en');
    fireEvent.keyDown(window, { key: 'v' });
    expect(play).toHaveBeenCalledTimes(1);
    expect(bootSound.bootSession.lang).toBe('en');
  });

  it('scrolling before choosing skips the boot with xin chào and no sound', () => {
    const progress = vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const play = vi.fn();
    vi.spyOn(bootSound, 'createBootSound').mockReturnValue({ play });
    const frame = manualFrames();
    const { rerender } = render(<Greeting />);
    frame(0); frame(2000);
    progress.mockReturnValue(0.05);
    rerender(<Greeting />);
    expect(screen.queryByText('booting hieu.dev')).toBeNull();
    expect(play).not.toHaveBeenCalled();
    expect(bootSound.bootSession.lang).toBe('vi');
    expect(screen.getByRole('heading', { level: 1, name: "xin chào — I'm Hieu, a Software Engineer" })).toBeInTheDocument();
  });

  it('boots once per page load', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    bootSound.bootSession.done = true;
    render(<Greeting />);
    expect(screen.queryByText('booting hieu.dev')).toBeNull();
  });

  it('shows a boot progress bar before the word, gone once the visitor scrolls', () => {
    const progress = vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const { rerender } = render(<Greeting />);
    expect(screen.getByText('booting hieu.dev')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
    progress.mockReturnValue(0.05);
    rerender(<Greeting />);
    expect(screen.queryByText('booting hieu.dev')).toBeNull();
    progress.mockReturnValue(0);
    rerender(<Greeting />);
    expect(screen.queryByText('booting hieu.dev')).toBeNull();
  });

  it('shows a portrait frame with a placeholder until a photo is set', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.1);
    const { container } = render(<Greeting />);
    const frame = container.querySelector<HTMLElement>('[data-greeting-portrait]');
    expect(frame).not.toBeNull();
    expect(frame).toHaveTextContent('fig. 00 — portrait');
    expect(frame!.querySelector('img')).toBeNull();
  });

  it('keeps the portrait frame above the second line on short screens', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.1);
    const { container } = render(<Greeting />);
    const frame = container.querySelector<HTMLElement>('[data-greeting-portrait]')!;
    // Line 2 starts at the panel's vertical centre: the frame (caption included) ends above it,
    // and its width is capped by the height left above, measured on the panel (a size container).
    expect(frame.className).toMatch(/bottom-\[calc\(50%\+/);
    expect(frame.className).not.toMatch(/top-\[/);
    expect(frame.className).toMatch(/cqh/);
    expect(frame.parentElement!.className).toMatch(/@container\/panel|\[container-type:size\]/);
  });

  it('labels the panel in English', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.1);
    render(<Greeting />);
    expect(screen.getByText('01 — greeting')).toBeInTheDocument();
    expect(screen.queryByText('01 — xin chào')).toBeNull();
  });

  it('splits the remaining scroll evenly into slides in both directions', async () => {
    const progress = vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.42);
    const { rerender, container } = render(<Greeting />);
    expect(await screen.findByText(defaultIntro.slides[0].label)).toBeVisible();
    expect(container.querySelector<HTMLElement>('#xin-chao')?.style.height).toBe(`${defaultIntro.slides.length * 90 + 480}svh`);
    for (const index of [1, 2, 1, 0]) {
      progress.mockReturnValue(0.42 + (index + 0.5) * 0.58 / defaultIntro.slides.length);
      rerender(<Greeting />);
      expect(screen.getByText(defaultIntro.slides[index].label)).toBeVisible();
    }
    progress.mockReturnValue(1);
    rerender(<Greeting />);
    expect(screen.getByText(defaultIntro.slides.at(-1)!.label)).toBeVisible();
  });

  it('a clicked tab stays selected once the scroll lands on whole pixels', async () => {
    const progress = vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.5);
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    const user = userEvent.setup();
    const { rerender, container } = render(<Greeting />);
    const section = container.querySelector<HTMLElement>('#xin-chao')!;
    // Section top at the page top, 7311px tall: a span whose slide starts fall between pixels.
    vi.spyOn(section, 'getBoundingClientRect').mockReturnValue({ top: 0, height: 7311 + window.innerHeight } as DOMRect);
    for (const index of [1, 2, 0]) {
      await user.click(await screen.findByRole('tab', { name: new RegExp(defaultIntro.slides[index].label) }));
      const { top } = scrollTo.mock.lastCall![0] as ScrollToOptions;
      // The browser settles on a whole pixel, rounding down.
      progress.mockReturnValue(Math.floor(top!) / 7311);
      rerender(<Greeting />);
      expect(screen.getByRole('tab', { name: new RegExp(defaultIntro.slides[index].label) })).toHaveAttribute('aria-selected', 'true');
    }
  });

  it('a clicked tab jumps instead of smooth scrolling', async () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.5);
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    const user = userEvent.setup();
    render(<Greeting />);
    await user.click(await screen.findByRole('tab', { name: new RegExp(defaultIntro.slides[1].label) }));
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'instant' }));
  });

  it('takes clicks as soon as the about card has finished revealing', () => {
    const progress = vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.4 * 0.7);
    const { rerender, container } = render(<Greeting />);
    const about = container.querySelector<HTMLElement>('#about')!;
    expect(about.style.pointerEvents).toBe('none');
    progress.mockReturnValue(0.4 * 0.76);
    rerender(<Greeting />);
    expect(about.style.pointerEvents).toBe('auto');
  });
});

// Intro content contracts carried forward from the retired hero.

const stored: Intro = {
  slides: [
    { label: 'about', body: 'First paragraph.\n\nSecond paragraph.', image: '/intro/hanoi.jpg' },
    { label: 'study', body: 'Studied things.', image: null },
    { label: 'work', body: 'Builds things.', image: 'https://example.com/work.jpg' },
  ],
  stats: [{ label: 'production projects', value: '6' }],
  updatedAt: '2026-12-17T00:00:00.000Z',
};

describe('Greeting intro content', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })));
  });

  it('renders stored paragraphs and stats', async () => {
    vi.mocked(api.intro.get).mockResolvedValueOnce(stored);
    render(<Greeting />);
    expect((await screen.findByText('First paragraph.')).closest('p')).toHaveTextContent('First paragraph.');
    expect(screen.getByText('Second paragraph.').tagName).toBe('P');
    expect(screen.getByText('production projects')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
  });

  it('shows one slide at a time through tabs, arrows and arrow keys', async () => {
    vi.mocked(api.intro.get).mockResolvedValueOnce(stored);
    const user = userEvent.setup();
    render(<Greeting />);
    const about = await screen.findByRole('tab', { name: /about/ });
    const study = screen.getByRole('tab', { name: /study/ });
    const work = screen.getByRole('tab', { name: /work/ });
    expect(about).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByRole('tabpanel')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'previous slide' })).toBeDisabled();
    await user.click(work);
    expect(work).toHaveAttribute('aria-selected', 'true');
    expect(about).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByText('Builds things.')).toBeInTheDocument();
    expect(screen.queryByText('First paragraph.')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'next slide' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'previous slide' }));
    expect(study).toHaveAttribute('aria-selected', 'true');
    study.focus();
    await user.keyboard('{ArrowLeft}');
    expect(about).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowRight}');
    expect(study).toHaveAttribute('aria-selected', 'true');
  });

  it('shows the active image and none for a slide without one', async () => {
    vi.mocked(api.intro.get).mockResolvedValueOnce(stored);
    const user = userEvent.setup();
    const { container } = render(<Greeting />);
    await screen.findByRole('tab', { name: /about/ });
    const shown = () => Array.from(container.querySelectorAll('img')).filter(img => img.style.opacity === '1').map(img => img.getAttribute('src'));
    expect(shown()).toEqual(['/intro/hanoi.jpg']);
    await user.click(screen.getByRole('tab', { name: /study/ }));
    expect(shown()).toEqual([]);
    await user.click(screen.getByRole('tab', { name: /work/ }));
    expect(shown()).toEqual(['https://example.com/work.jpg']);
  });

  it('renders no images when no slide has an image', async () => {
    vi.mocked(api.intro.get).mockResolvedValueOnce({ ...stored, slides: stored.slides.map(slide => ({ ...slide, image: null })) });
    const { container } = render(<Greeting />);
    await screen.findByText('First paragraph.');
    expect(container.querySelector('img')).toBeNull();
  });

  it.each([
    ['no intro is saved', () => vi.mocked(api.intro.get).mockResolvedValueOnce(null)],
    ['the API fails', () => vi.mocked(api.intro.get).mockRejectedValueOnce(new Error('down'))],
  ])('falls back to default slide content when %s', async (_name, arrange) => {
    arrange();
    render(<Greeting />);
    const panel = await screen.findByRole('tabpanel');
    defaultIntro.slides[0].body.split('\n\n').forEach(paragraph => expect(panel).toHaveTextContent(paragraph));
  });

  it('renders no stats list when there are no stats', async () => {
    vi.mocked(api.intro.get).mockResolvedValueOnce({ ...stored, stats: [] });
    render(<Greeting />);
    await screen.findByText('First paragraph.');
    expect(screen.queryByRole('list', { name: 'at a glance' })).not.toBeInTheDocument();
  });
});
