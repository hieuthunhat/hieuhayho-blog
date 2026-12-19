import { describe, expect, it } from 'vitest';
import { HELLO_STROKES, strokeSlice, type Pt } from '@/lib/notebook/hello';

const length = (strokes: Pt[][] | ReadonlyArray<ReadonlyArray<Pt>>) =>
  strokes.reduce((sum, stroke) => sum + stroke.slice(1).reduce((s, [x, y], i) => s + Math.hypot(x - stroke[i][0], y - stroke[i][1]), 0), 0);

describe('Hello letterforms', () => {
  it('writes nothing at the start and the whole word at the end', () => {
    expect(strokeSlice(0)).toEqual([]);
    expect(strokeSlice(1)).toEqual(HELLO_STROKES.map((stroke) => stroke.map(([x, y]) => [x, y])));
  });

  it('grows steadily with the quill', () => {
    const total = length(HELLO_STROKES);
    let previous = -1;
    for (let k = 0; k <= 1.0001; k += 0.1) {
      const written = length(strokeSlice(k));
      expect(written).toBeGreaterThan(previous);
      previous = written;
    }
    expect(length(strokeSlice(0.5)) / total).toBeCloseTo(0.5, 2);
  });

  it('has a capital H, then one flowing stroke for e-l-l-o', () => {
    expect(HELLO_STROKES.length).toBeGreaterThanOrEqual(3);
    expect(HELLO_STROKES.at(-1)!.length).toBeGreaterThan(80);
  });

  it('stays inside the unit box', () => {
    for (const stroke of HELLO_STROKES) for (const [x, y] of stroke) {
      expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(1);
    }
  });
});
