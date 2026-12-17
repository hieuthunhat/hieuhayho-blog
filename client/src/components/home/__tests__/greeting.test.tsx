import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { defaultIntro } from '@/content/default-intro';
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
    expect(screen.getByRole('heading', { level: 1, name: "xin chào — I'm Hiếu, a Software Engineer" })).toBeInTheDocument();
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
    expect(container.querySelector<HTMLElement>('#xin-chao')?.style.height).toBe('');
    expect(await screen.findByText(defaultIntro.slides[0].label)).toBeVisible();
    expect(document.documentElement.dataset.pageTone).toBeUndefined();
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

describe('animated greeting timeline', () => {
  beforeEach(() => {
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

  it('splits the remaining scroll evenly into slides in both directions', async () => {
    const progress = vi.spyOn(scrollStage, 'useScrollProgress').mockReturnValue(0.42);
    const { rerender, container } = render(<Greeting />);
    expect(await screen.findByText(defaultIntro.slides[0].label)).toBeVisible();
    expect(container.querySelector<HTMLElement>('#xin-chao')?.style.height).toBe(`${defaultIntro.slides.length * 140 + 480}svh`);
    for (const index of [1, 2, 1, 0]) {
      progress.mockReturnValue(0.42 + (index + 0.5) * 0.58 / defaultIntro.slides.length);
      rerender(<Greeting />);
      expect(screen.getByText(defaultIntro.slides[index].label)).toBeVisible();
    }
    progress.mockReturnValue(1);
    rerender(<Greeting />);
    expect(screen.getByText(defaultIntro.slides.at(-1)!.label)).toBeVisible();
  });
});
