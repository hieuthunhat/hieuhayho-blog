import { expect, it } from 'vitest';
import { makeScript, type Pt } from '@/lib/notebook/script';

const two: Pt[][] = [[[0, 0], [1, 0]], [[0, 1], [1, 1]]];

it('writes nothing at the start and everything at the end', () => {
  const script = makeScript(two);
  expect(script.slice(0)).toEqual([]);
  expect(script.slice(1)).toEqual(script.strokes.map((s) => s.map(([x, y]) => [x, y])));
});

it('slices by arc length across strokes: a quarter is halfway along the first stroke', () => {
  const part = makeScript(two).slice(0.25);
  expect(part).toHaveLength(1);
  expect(part[0].at(-1)![0]).toBeCloseTo(0.5, 1);
});

it('never takes ink back as k grows', () => {
  const script = makeScript(two);
  let last = 0;
  for (let k = 0.1; k <= 1; k += 0.1) {
    const n = script.slice(k).reduce((sum, s) => sum + s.length, 0);
    expect(n).toBeGreaterThanOrEqual(last);
    last = n;
  }
});
