import { beforeEach, afterEach, describe, expect, it, vi, type Mock } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { defaultIntro } from '@/content/default-intro';
import { api } from '@/lib/api';
import { resetIntroCache } from '@/lib/use-intro';
import type { Intro } from '@/lib/types';
import * as scrollStage from '@/lib/scroll-stage';
import { getSound, resetSoundForTests } from '@/lib/sound';
import * as candleScene from '../candle-scene';
import { HELLO_DONE, TIMING } from '../candle-scene';
import Greeting, { introReducer, introSession, type IntroPhase } from '../greeting';
import { capFirst } from '@/lib/cap-first';

vi.mock('@/lib/api', () => ({ api: { intro: { get: vi.fn().mockResolvedValue(null) } } }));

beforeEach(() => {
  resetIntroCache();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  introSession.done = false;
  resetSoundForTests();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('introReducer', () => {
  const at = (phase: IntroPhase, litAt: number | null = null, openAt: number | null = null) => ({ phase, mounted: 0, litAt, openAt });

  it('ignores a press before the scene has faded in', () => {
    expect(introReducer(at('dark'), { type: 'press', at: TIMING.fadeIn - 0.1 }).phase).toBe('dark');
  });
  it('lights the candle on a press once faded in', () => {
    expect(introReducer(at('dark'), { type: 'press', at: TIMING.fadeIn })).toEqual(at('lit', TIMING.fadeIn));
  });
  it('ignores a second press before "unroll the scroll" shows', () => {
    expect(introReducer(at('lit', 2), { type: 'press', at: 2 + TIMING.litReady - 0.1 }).phase).toBe('lit');
  });
  it('opens the scroll on a press once the prompt shows', () => {
    expect(introReducer(at('lit', 2), { type: 'press', at: 2 + TIMING.litReady })).toEqual(at('opening', 2, 2 + TIMING.litReady));
  });
  it('finishes when Hello is written', () => {
    expect(introReducer(at('opening', 2, 3), { type: 'written' }).phase).toBe('done');
  });
  it('skips on a scroll before the first press', () => {
    expect(introReducer(at('dark'), { type: 'scroll' }).phase).toBe('skipped');
  });
  it.each<IntroPhase>(['lit', 'opening'])('ignores scrolling while %s (the page is locked)', (phase) => {
    expect(introReducer(at(phase, 2, 3), { type: 'scroll' }).phase).toBe(phase);
  });
  it.each<IntroPhase>(['done', 'skipped'])('ignores presses once %s', (phase) => {
    expect(introReducer(at(phase, 2, 3), { type: 'press', at: 99 }).phase).toBe(phase);
  });
});

describe('Greeting', () => {
  it('has one h1 that reads Hello and the name', () => {
    render(<Greeting />);
    expect(screen.getByRole('heading', { level: 1, name: "Hello — I'm Hieu, a Software Engineer" })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('renders the about card', async () => {
    render(<Greeting />);
    expect(await screen.findByText(capFirst(defaultIntro.slides[0].label))).toBeVisible();
  });

  it('without canvas shows a handwritten Hello on paper, and the about card', async () => {
    const { container } = render(<Greeting />);
    expect(await screen.findByText(capFirst(defaultIntro.slides[0].label))).toBeVisible();
    expect(container.querySelector('canvas')).toBeNull();
    expect(container.querySelector<HTMLElement>('#hello')?.style.height).toBe('');
    expect(screen.getByText('Hello')).toBeVisible();
    expect(screen.queryByRole('button', { name: /Light the candle/ })).toBeNull();
  });

  it('takes over the dark the page booted in (index.html), once its own stage is up', () => {
    document.documentElement.dataset.boot = 'dark';
    render(<Greeting />);
    expect(document.documentElement.dataset.boot).toBeUndefined();
  });

  it('greeting clears page tone on unmount', () => {
    const { unmount } = render(<Greeting />);
    unmount();
    expect(document.documentElement.dataset.pageTone).toBeUndefined();
  });
});

// Drive requestAnimationFrame and the clock by hand: frame(ms) sets performance.now() and runs the queue.
function manualFrames() {
  let queue: FrameRequestCallback[] = [];
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { queue.push(cb); return queue.length; });
  vi.stubGlobal('cancelAnimationFrame', () => { queue = []; });
  return (ms: number) => act(() => { now = ms; const run = queue; queue = []; run.forEach((cb) => cb(ms)); });
}

describe('candle intro', () => {
  let draw: Mock<(s: candleScene.SceneState) => void>;
  let resize: Mock<() => void>;
  let sound: ReturnType<typeof getSound>;
  beforeEach(() => {
    draw = vi.fn(); resize = vi.fn();
    vi.spyOn(candleScene, 'createCandleScene').mockReturnValue({ draw, resize });
    sound = getSound();
    vi.spyOn(sound, 'unlock').mockImplementation(() => {});
    vi.spyOn(sound, 'fire').mockImplementation(() => {});
    vi.spyOn(sound, 'play').mockImplementation(() => {});
  });

  const light = (frame: (ms: number) => void) => {
    frame(1300);
    fireEvent.click(screen.getByRole('button', { name: /Light the candle/ }));
  };
  const unroll = (frame: (ms: number) => void) => {
    light(frame);
    frame(2400);
    fireEvent.click(screen.getByRole('button', { name: /Unroll the scroll/ }));
  };

  it('offers "light the candle" once the scene has faded in; the press lights it and starts the fire', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const frame = manualFrames();
    render(<Greeting />);
    frame(0);
    expect(screen.queryByRole('button', { name: /Light the candle/ })).toBeNull();
    light(frame);
    expect(sound.unlock).toHaveBeenCalledTimes(1);
    expect(sound.fire).toHaveBeenCalledWith('full');
    frame(1500);
    expect(screen.queryByRole('button', { name: /Unroll the scroll/ })).toBeNull();
    frame(2400);
    expect(screen.getByRole('button', { name: /Unroll the scroll/ })).toBeInTheDocument();
    expect(draw.mock.lastCall![0]).toMatchObject({ lit: expect.closeTo(1.1, 5), open: null });
  });

  it('a double press on the candle does not open the scroll', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const frame = manualFrames();
    render(<Greeting />);
    frame(1300);
    const button = screen.getByRole('button', { name: /Light the candle/ });
    fireEvent.click(button);
    fireEvent.click(button);
    frame(1400);
    expect(sound.play).not.toHaveBeenCalled();
    expect(draw.mock.lastCall![0].open).toBeNull();
  });

  it('the second press unrolls with its sound, the quill scratches while writing, and the fire settles after Hello', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const frame = manualFrames();
    render(<Greeting />);
    unroll(frame);
    expect(sound.play).toHaveBeenCalledWith('unroll');
    frame(2400 + TIMING.write[0] * 1000 + 16);
    expect(sound.play).toHaveBeenCalledWith('scratch', { seconds: TIMING.write[1] - TIMING.write[0] });
    expect(sound.fire).not.toHaveBeenCalledWith('ambient');
    frame(2400 + HELLO_DONE * 1000 + 16);
    expect(sound.fire).toHaveBeenLastCalledWith('ambient');
    expect(sound.play).toHaveBeenCalledTimes(2);
  });

  it('locks scrolling from the first press until Hello is written', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const frame = manualFrames();
    render(<Greeting />);
    frame(1000);
    expect(document.documentElement.dataset.introLock).toBeUndefined();
    light(frame);
    expect(document.documentElement.dataset.introLock).toBe('');
    const wheel = new WheelEvent('wheel', { cancelable: true });
    window.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);
    frame(2400);
    fireEvent.click(screen.getByRole('button', { name: /Unroll the scroll/ }));
    expect(document.documentElement.dataset.introLock).toBe('');
    frame(2400 + HELLO_DONE * 1000 + 16);
    expect(document.documentElement.dataset.introLock).toBeUndefined();
    const later = new WheelEvent('wheel', { cancelable: true });
    window.dispatchEvent(later);
    expect(later.defaultPrevented).toBe(false);
  });

  it('lets the scene go when home unmounts', () => {
    const dispose = vi.fn();
    vi.mocked(candleScene.createCandleScene).mockReturnValue({ draw, resize, dispose });
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    manualFrames();
    const { unmount } = render(<Greeting />);
    expect(dispose).not.toHaveBeenCalled();
    unmount();
    expect(dispose).toHaveBeenCalledTimes(1);
  });

  it('a focus jump while locked is pulled back to the intro', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const frame = manualFrames();
    render(<Greeting />);
    light(frame);
    Object.defineProperty(window, 'scrollY', { value: 900, configurable: true });
    try {
      window.dispatchEvent(new Event('scroll'));
      expect(scrollTo).toHaveBeenCalledWith(0, 0);
    } finally {
      Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    }
  });

  it('Hello is written and the page released even when no frame runs', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const frame = manualFrames();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      render(<Greeting />);
      unroll(frame);
      expect(document.documentElement.dataset.introLock).toBe('');
      act(() => { vi.advanceTimersByTime(HELLO_DONE * 1000 + 200); });
      expect(document.documentElement.dataset.introLock).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it('once Hello is written, a cue says to turn the page, and goes once the reader scrolls', () => {
    const progress = vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const frame = manualFrames();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const { rerender } = render(<Greeting />);
      unroll(frame);
      expect(screen.queryByText('Turn the page')).toBeNull();
      act(() => { vi.advanceTimersByTime(HELLO_DONE * 1000 + 200); });
      expect(screen.getByText('Turn the page')).toBeInTheDocument();
      expect(screen.getByText('Scroll, or press ↓')).toBeInTheDocument();
      progress.mockReturnValue(0.02);
      rerender(<Greeting />);
      expect(screen.queryByText('Turn the page')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('on a touch screen the prompts say tap and swipe, not click and press', () => {
    vi.stubGlobal('matchMedia', vi.fn((query: string) => ({
      matches: query === '(pointer: coarse)',
      addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })));
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const frame = manualFrames();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      render(<Greeting />);
      frame(1300);
      expect(screen.getByText('Tap')).toBeInTheDocument();
      expect(screen.queryByText('Click, or press Enter')).toBeNull();
      unroll(frame);
      act(() => { vi.advanceTimersByTime(HELLO_DONE * 1000 + 200); });
      expect(screen.getByText('Swipe up')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('scrolling before the first press skips to the end state, silently', () => {
    const progress = vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const frame = manualFrames();
    const { rerender } = render(<Greeting />);
    frame(500);
    progress.mockReturnValue(0.05);
    rerender(<Greeting />);
    frame(600);
    expect(sound.unlock).not.toHaveBeenCalled();
    expect(sound.fire).not.toHaveBeenCalled();
    expect(draw.mock.lastCall![0].open).toBeGreaterThanOrEqual(HELLO_DONE);
    expect(screen.queryByRole('button', { name: /Light the candle/ })).toBeNull();
  });

  it('leaving home mid-intro puts the fire out and releases the page', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const frame = manualFrames();
    const { unmount } = render(<Greeting />);
    unroll(frame);
    unmount();
    expect(sound.fire).toHaveBeenLastCalledWith('off');
    expect(document.documentElement.dataset.introLock).toBeUndefined();
  });

  it('a resize redraws the same moment instead of restarting', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const frame = manualFrames();
    render(<Greeting />);
    light(frame);
    frame(2000);
    const before = draw.mock.lastCall![0];
    act(() => { window.dispatchEvent(new Event('resize')); });
    expect(resize).toHaveBeenCalled();
    expect(draw.mock.lastCall![0]).toMatchObject({ lit: before.lit, open: before.open });
  });

  it('coming back to home in the same page load shows the end state, with no prompt and no fire', () => {
    introSession.done = true;
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const frame = manualFrames();
    render(<Greeting />);
    frame(2000);
    expect(screen.queryByRole('button', { name: /Light the candle/ })).toBeNull();
    expect(draw.mock.lastCall![0].open).toBeGreaterThanOrEqual(HELLO_DONE);
    expect(sound.fire).not.toHaveBeenCalled();
  });

  it('puts keyboard focus on the prompt when nothing else has it', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const frame = manualFrames();
    render(<Greeting />);
    frame(1300);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /Light the candle/ }));
  });

  it('has its own sound toggle while the nav is hidden', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0);
    const { container } = render(<Greeting />);
    expect(container.querySelector('#hello button[aria-label="sound on"]')).not.toBeNull();
  });

  it('reduced motion draws the lit desk with Hello once: no prompt, no lock, no sound', () => {
    vi.stubGlobal('matchMedia', vi.fn((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })));
    const { container } = render(<Greeting />);
    expect(draw).toHaveBeenCalledWith(expect.objectContaining({ still: true }));
    expect(screen.queryByRole('button', { name: /Light the candle/ })).toBeNull();
    expect(container.querySelector<HTMLElement>('#hello')?.style.height).toBe('');
    expect(document.documentElement.dataset.introLock).toBeUndefined();
    expect(document.documentElement.dataset.pageTone).toBeUndefined();
    expect(document.documentElement.dataset.homeIntro).toBeUndefined();
    expect(sound.unlock).not.toHaveBeenCalled();
  });

  it('the paper sheet shrinks into the portrait slot by transform: its box never changes, so no layout per frame', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const cls = this.getAttribute('class') ?? '';
      if (/(^|\s)sticky(\s|$)/.test(cls)) return { left: 0, top: 0, width: 400, height: 800 } as DOMRect;
      if (/aspect-video/.test(cls)) return { left: 20, top: 100, width: 300, height: 200 } as DOMRect;
      return { left: 0, top: 0, width: 0, height: 0 } as DOMRect;
    });
    const progress = vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.4 * 0.6);
    const { container, rerender } = render(<Greeting />);
    const sheet = () => container.querySelector<HTMLElement>('[data-cover-sheet]')!;
    await waitFor(() => expect(sheet().style.transform).toMatch(/scale\(/));
    const box = (el: HTMLElement) => [el.style.left, el.style.top, el.style.width, el.style.height];
    const mid = { box: box(sheet()), transform: sheet().style.transform };
    expect(mid.box).toEqual(['0px', '0px', '400px', '800px']);
    progress.mockReturnValue(0.4 * 0.7);
    rerender(<Greeting />);
    expect(box(sheet())).toEqual(mid.box);
    expect(sheet().style.transform).not.toBe(mid.transform);
    // Fully shrunk, it sits exactly on the slot: 300x200 at (20, 100).
    expect(sheet().style.transform).toBe('translate(20px, 100px) scale(0.75, 0.25)');
  });

  it('writes the panel in ink on paper, not white on blue', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.3);
    const { container } = render(<Greeting />);
    expect(screen.getByText("I'm Hieu")).toBeInTheDocument();
    expect(screen.getByText('a Software Engineer')).toBeInTheDocument();
    expect(container.innerHTML).not.toMatch(/2563eb|text-white|blue/);
  });

  it('fades the candle scene out onto the page paper as the dive ends, instead of painting paper into it', () => {
    const progress = vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.4 * 0.1);
    const { rerender, container } = render(<Greeting />);
    const canvasEl = () => container.querySelector('canvas')!;
    expect(Number(canvasEl().style.opacity || 1)).toBe(1);
    progress.mockReturnValue(0.4 * 0.17);
    rerender(<Greeting />);
    const mid = Number(canvasEl().style.opacity);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    progress.mockReturnValue(0.4 * 0.2);
    rerender(<Greeting />);
    expect(Number(canvasEl().style.opacity)).toBe(0);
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

  it('a return to home past the intro never hides the nav, not even for the frame before the scroll is measured', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValueOnce(0).mockReturnValue(0.9);
    const observer = new MutationObserver(() => {});
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-home-intro', 'data-page-tone'] });
    const { unmount } = render(<Greeting />);
    const flips = observer.takeRecords();
    observer.disconnect();
    expect(flips).toEqual([]);
    expect(document.documentElement.dataset.homeIntro).toBeUndefined();
    unmount();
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

  it('shows the drawn portrait in the Fig. 00 frame', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.1);
    const { container } = render(<Greeting />);
    const frame = container.querySelector<HTMLElement>('[data-greeting-portrait]');
    expect(frame).not.toBeNull();
    expect(frame).toHaveTextContent('Fig. 00 — Portrait');
    expect(frame!.querySelector('img')).toHaveAttribute('src', '/intro/greeting-portrait.svg');
  });

  it('sets the portrait beside the name, as one centred group sized by the panel', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.1);
    const { container } = render(<Greeting />);
    const frame = container.querySelector<HTMLElement>('[data-greeting-portrait]')!;
    const group = frame.parentElement!;
    // Name and portrait share one flex row, centred on the panel (rv2.0: the portrait was far off in a corner).
    expect(group.className).toMatch(/\bflex\b/);
    expect(group.className).toMatch(/items-center/);
    expect(group.className).toMatch(/justify-center/);
    expect(group).toHaveTextContent("I'm Hieu");
    expect(frame.className).not.toMatch(/\babsolute\b/);
    // Its width is capped by the panel's height (a size container), so it never outgrows a short screen.
    expect(frame.className).toMatch(/cqh/);
    expect(group.parentElement!.className).toMatch(/@container\/panel|\[container-type:size\]/);
  });

  it('labels the panel in English', () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.1);
    render(<Greeting />);
    expect(screen.getByText('01 — Greeting')).toBeInTheDocument();
    expect(screen.queryByText('01 — xin chào')).toBeNull();
  });

  it('splits the remaining scroll evenly into slides in both directions', async () => {
    const progress = vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.42);
    const { rerender, container } = render(<Greeting />);
    expect(await screen.findByText(capFirst(defaultIntro.slides[0].label))).toBeVisible();
    expect(container.querySelector<HTMLElement>('#hello')?.style.height).toBe(`${defaultIntro.slides.length * 90 + 480}svh`);
    for (const index of [1, 2, 1, 0]) {
      progress.mockReturnValue(0.42 + (index + 0.5) * 0.58 / defaultIntro.slides.length);
      rerender(<Greeting />);
      expect(screen.getByText(capFirst(defaultIntro.slides[index].label))).toBeVisible();
    }
    progress.mockReturnValue(1);
    rerender(<Greeting />);
    expect(screen.getByText(capFirst(defaultIntro.slides.at(-1)!.label))).toBeVisible();
  });

  it('a clicked tab stays selected once the scroll lands on whole pixels', async () => {
    const progress = vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.5);
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    const user = userEvent.setup();
    const { rerender, container } = render(<Greeting />);
    const section = container.querySelector<HTMLElement>('#hello')!;
    // Section top at the page top, 7311px tall: a span whose slide starts fall between pixels.
    vi.spyOn(section, 'getBoundingClientRect').mockReturnValue({ top: 0, height: 7311 + window.innerHeight } as DOMRect);
    for (const index of [1, 2, 0]) {
      await user.click(await screen.findByRole('tab', { name: new RegExp(capFirst(defaultIntro.slides[index].label)) }));
      const { top } = scrollTo.mock.lastCall![0] as ScrollToOptions;
      // The browser settles on a whole pixel, rounding down.
      progress.mockReturnValue(Math.floor(top!) / 7311);
      rerender(<Greeting />);
      expect(screen.getByRole('tab', { name: new RegExp(capFirst(defaultIntro.slides[index].label)) })).toHaveAttribute('aria-selected', 'true');
    }
  });

  it('a clicked tab jumps instead of smooth scrolling', async () => {
    vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.5);
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    const user = userEvent.setup();
    render(<Greeting />);
    await user.click(await screen.findByRole('tab', { name: new RegExp(capFirst(defaultIntro.slides[1].label)) }));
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
    expect(screen.getByText('Production projects')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
  });

  it('shows one slide at a time through tabs, arrows and arrow keys', async () => {
    vi.mocked(api.intro.get).mockResolvedValueOnce(stored);
    const user = userEvent.setup();
    render(<Greeting />);
    const about = await screen.findByRole('tab', { name: /About/ });
    const study = screen.getByRole('tab', { name: /Study/ });
    const work = screen.getByRole('tab', { name: /Work/ });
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
    await screen.findByRole('tab', { name: /About/ });
    const shown = () => Array.from(container.querySelectorAll('img')).filter(img => img.style.opacity === '1').map(img => img.getAttribute('src'));
    expect(shown()).toEqual(['/intro/hanoi.jpg']);
    await user.click(screen.getByRole('tab', { name: /Study/ }));
    expect(shown()).toEqual([]);
    await user.click(screen.getByRole('tab', { name: /Work/ }));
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
