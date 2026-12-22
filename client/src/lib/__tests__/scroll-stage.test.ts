import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clamp, ease, lerp, range, usePrefersReducedMotion, useScrollProgress } from '@/lib/scroll-stage';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('scroll-stage helpers', () => {
  it('clamps ranges and interpolates values', () => {
    expect(range(0.5, 0.4, 0.6)).toBe(0.5);
    expect(range(0.1, 0.4, 0.6)).toBe(0);
    expect(range(0.9, 0.4, 0.6)).toBe(1);
    expect(clamp(-1)).toBe(0);
    expect(clamp(5, 2, 4)).toBe(4);
    expect(lerp(10, 20, 0.5)).toBe(15);
  });

  it('uses easeInOutCubic', () => {
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(0.5)).toBe(0.5);
    expect(ease(0.25)).toBe(0.0625);
    expect(ease(0.75)).toBe(0.9375);
  });
});

describe('usePrefersReducedMotion', () => {
  it('returns false when matchMedia is missing', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(renderHook(usePrefersReducedMotion).result.current).toBe(false);
  });

  it('matches reduced motion, follows changes and removes its listener', () => {
    const media = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    const matchMedia = vi.fn(() => media);
    vi.stubGlobal('matchMedia', matchMedia);
    const { result, unmount } = renderHook(usePrefersReducedMotion);
    expect(matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
    expect(result.current).toBe(true);
    const listener = media.addEventListener.mock.calls[0][1];
    act(() => {
      media.matches = false;
      listener();
    });
    expect(result.current).toBe(false);
    unmount();
    expect(media.removeEventListener).toHaveBeenCalledWith('change', listener);
  });
});

describe('useScrollProgress', () => {
  it('measures the prototype formula in one frame and cleans up on unmount', () => {
    const request = vi.fn((_callback: FrameRequestCallback) => 42);
    const cancel = vi.fn();
    vi.stubGlobal('requestAnimationFrame', request);
    vi.stubGlobal('cancelAnimationFrame', cancel);
    vi.stubGlobal('innerHeight', 800);
    const element = document.createElement('section');
    const rect = vi.spyOn(element, 'getBoundingClientRect');
    rect.mockReturnValue({ top: -600, height: 2000 } as DOMRect);
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    const ref = { current: element };
    const { result, unmount } = renderHook(() => useScrollProgress(ref));
    // The first reading is taken before paint (see the next test).
    expect(result.current).toBe(0.5);
    rect.mockClear();
    act(() => {
      window.dispatchEvent(new Event('scroll'));
      window.dispatchEvent(new Event('resize'));
    });
    expect(request).toHaveBeenCalledTimes(1);
    act(() => request.mock.calls[0][0](0));
    expect(result.current).toBe(0.5);
    expect(rect).toHaveBeenCalledTimes(1);
    const scroll = add.mock.calls.find(([event]) => event === 'scroll')!;
    const resize = add.mock.calls.find(([event]) => event === 'resize')!;
    expect(scroll[2]).toEqual({ passive: true });
    act(() => window.dispatchEvent(new Event('scroll')));
    unmount();
    expect(cancel).toHaveBeenCalledWith(42);
    expect(remove).toHaveBeenCalledWith('scroll', scroll[1]);
    expect(remove).toHaveBeenCalledWith('resize', resize[1]);
  });

  it('eases toward later scroll positions instead of jumping', () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.stubGlobal('innerHeight', 800);
    const element = document.createElement('section');
    const rect = vi.spyOn(element, 'getBoundingClientRect');
    rect.mockReturnValue({ top: 0, height: 2000 } as DOMRect);
    const { result } = renderHook(() => useScrollProgress({ current: element }));
    act(() => frames.shift()!(0));
    expect(result.current).toBe(0);

    rect.mockReturnValue({ top: -1200, height: 2000 } as DOMRect);
    act(() => window.dispatchEvent(new Event('scroll')));
    act(() => frames.shift()!(1000));
    expect(result.current).toBeCloseTo(0.14);
    let now = 1000;
    while (frames.length) act(() => frames.shift()!((now += 16.7)));
    expect(result.current).toBe(1);
  });

  it('has the real position on its first committed value: measured before paint, not a frame later', () => {
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.stubGlobal('innerHeight', 800);
    const element = document.createElement('section');
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({ top: -600, height: 2000 } as DOMRect);
    const { result } = renderHook(() => useScrollProgress({ current: element }));
    expect(result.current).toBe(0.5);
  });
});
