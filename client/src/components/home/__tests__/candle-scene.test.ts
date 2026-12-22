import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCandleScene, flicker, HELLO_DONE, TIMING } from '../candle-scene';

// A 2D context that records every method call by name.
function recorder() {
  const calls: string[] = [];
  const gradient = { addColorStop: () => {} };
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (target, key: string) => {
      if (key in target) return target[key];
      return () => {
        calls.push(key);
        if (key.startsWith('create') && key.endsWith('Gradient')) return gradient;
        if (key === 'measureText') return { width: 10 };
        return undefined;
      };
    },
    set: (target, key: string, value) => { target[key] = value; return true; },
  });
  return { ctx, calls, count: (name: string) => calls.filter((c) => c === name).length };
}

let rec: ReturnType<typeof recorder>;
beforeEach(() => {
  rec = recorder();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => rec.ctx as unknown as CanvasRenderingContext2D);
});
afterEach(() => vi.restoreAllMocks());

const canvas = () => {
  const el = document.createElement('canvas');
  Object.defineProperty(el, 'clientWidth', { value: 1440 });
  Object.defineProperty(el, 'clientHeight', { value: 900 });
  return el;
};

describe('flicker', () => {
  it('stays within a candle flame and repeats for the same moment', () => {
    for (let i = 0; i < 10_000; i++) {
      const t = i * 0.0137;
      const f = flicker(t);
      expect(f).toBeGreaterThanOrEqual(0.82);
      expect(f).toBeLessThanOrEqual(1.12);
      expect(flicker(t)).toBe(f);
    }
  });
});

describe('createCandleScene', () => {
  it('finishes Hello inside the 4–6 s the spec allows', () => {
    expect(HELLO_DONE).toBe(TIMING.write[1]);
    expect(HELLO_DONE).toBeGreaterThanOrEqual(4);
    expect(HELLO_DONE).toBeLessThanOrEqual(6);
  });

  it('gives up without a 2D context', () => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    expect(createCandleScene(canvas())).toBeNull();
  });

  it('is dark before the candle is lit: no light, no flame', () => {
    const scene = createCandleScene(canvas())!;
    rec.calls.length = 0;
    scene.draw({ t: 2, lit: null, open: null, zoomIn: 0 });
    expect(rec.count('createRadialGradient')).toBe(0);
  });

  it('lights the desk once the candle is lit', () => {
    const scene = createCandleScene(canvas())!;
    rec.calls.length = 0;
    scene.draw({ t: 4, lit: 2, open: null, zoomIn: 0 });
    expect(rec.count('createRadialGradient')).toBeGreaterThan(0);
  });

  it('builds the desk once per resize, never per frame', () => {
    const create = vi.spyOn(document, 'createElement');
    const scene = createCandleScene(canvas())!;
    const afterBuild = create.mock.calls.filter(([tag]) => tag === 'canvas').length;
    for (let i = 0; i < 30; i++) scene.draw({ t: i / 30, lit: 1, open: i / 10, zoomIn: 0 });
    expect(create.mock.calls.filter(([tag]) => tag === 'canvas').length).toBe(afterBuild);
  });

  it('paints at most 2 device pixels per CSS pixel: a 3x phone gains nothing visible, and pays 2.25x the raster', () => {
    vi.stubGlobal('devicePixelRatio', 3);
    const el = canvas();
    createCandleScene(el);
    expect(el.width).toBe(1440 * 2);
    expect(el.height).toBe(900 * 2);
    vi.unstubAllGlobals();
  });

  // The hand-off to the page's paper is the page's: the canvas fades out over it (greeting.tsx).
  // Filling this canvas with the paper's tile pattern threw Chrome off its fast path for good:
  // on a phone every later frame took ~10x as long, scrolling back included.
  it('once the paper of the page covers the screen, draws nothing', () => {
    const scene = createCandleScene(canvas())!;
    rec.calls.length = 0;
    scene.draw({ t: 9, lit: 9, open: HELLO_DONE, zoomIn: 1 });
    expect(rec.calls).toEqual([]);
  });

  it('draws the end state still, without asking the clock', () => {
    const scene = createCandleScene(canvas())!;
    const now = vi.spyOn(performance, 'now');
    scene.draw({ t: 0, lit: null, open: null, zoomIn: 0, still: true });
    expect(now).not.toHaveBeenCalled();
    expect(rec.count('stroke')).toBeGreaterThan(0);
  });
});
