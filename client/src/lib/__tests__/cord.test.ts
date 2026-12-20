import { describe, expect, it } from 'vitest';
import { cordRoute, laneX, lengths, revealed, ropePaths } from '@/lib/notebook/cord';
import { drawStage, type Stage } from '@/lib/notebook/stages';

describe('the long sheet cord', () => {
  it('rides the right gutter, clear of the 1280px page column', () => {
    expect(laneX(1425)).toBeGreaterThan(1425 - (1425 - 1280) / 2 - 32 + 20);
    expect(laneX(1265)).toBeLessThan(1265);
    expect(laneX(1265)).toBeGreaterThan(1233);
  });

  it('runs from the out port down the lane into the next eye from above', () => {
    const { pts, turns, last } = cordRoute({ x: 1200, y: 100 }, { x: 1100, y: 1400 }, 1380);
    expect(pts[0]).toEqual({ x: 1200, y: 100 });
    expect(pts.at(-1)!.x).toBeCloseTo(1100);
    expect(pts.at(-1)!.y).toBeCloseTo(1400);
    expect(turns.map((t) => t.x)).toEqual([1380, 1380]);
    expect(pts[last]).toEqual(turns[1]);
    // Never back up the page: the reveal reads it top to bottom.
    for (let i = 1; i < pts.length; i++) expect(pts[i].y).toBeGreaterThanOrEqual(pts[i - 1].y - 1e-9);
  });

  it('swings out to the lane close under the out port, clear of content just below it', () => {
    const a = { x: 1240, y: 100 };
    const { pts } = cordRoute(a, { x: 1100, y: 1400 }, 1390);
    // Fortress at 1440px: the project cards' right edge (x≈1328) starts ~65px under the pulley.
    const crossing = pts.find((p) => p.x >= 1328)!;
    expect(crossing.y - a.y).toBeLessThan(55);
  });

  it('is drawn down only as far as the reading line', () => {
    const { pts } = cordRoute({ x: 1200, y: 100 }, { x: 1100, y: 1400 }, 1380);
    const s = lengths(pts);
    expect(revealed(pts, s, 50)).toBe(0);
    expect(revealed(pts, s, 5000)).toBe(s.at(-1));
    const half = revealed(pts, s, 700);
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(s.at(-1)!);
    expect(ropePaths(pts, s, 0, 1).strands).toBe('');
    const a = ropePaths(pts, s, half, 1);
    expect(a).toEqual(ropePaths(pts, s, half, 1));
    expect(a.twist.length).toBeGreaterThan(0);
  });

  it.each<[Stage, string[]]>([
    ['about', ['out']], ['exp', ['in', 'out']], ['cart', ['in', 'out']], ['fortress', ['in', 'out']],
    ['stack', ['in', 'out']], ['sheet', ['in']], ['quill', ['out']], ['quillRest', ['out']], ['compass', ['out']], ['labyrinth', ['out']],
  ])('ties %s on by its %j port(s), inside the drawing', (stage, keys) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg') as SVGSVGElement;
    const ports = drawStage(svg, stage);
    expect(Object.keys(ports).sort()).toEqual([...keys].sort());
    const [, , w, h] = svg.getAttribute('viewBox')!.split(' ').map(Number);
    for (const k of keys) {
      const [x, y] = svg.getAttribute(`data-port-${k}`)!.split(' ').map(Number);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(w);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(h);
    }
  });
});
