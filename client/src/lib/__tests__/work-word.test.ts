import { expect, it } from 'vitest';
import { WORK_ASPECT, WORK_STROKES, workSlice } from '@/lib/notebook/work-word';

it('has w, o, r, k and the full stop as five strokes', () => {
  expect(WORK_STROKES).toHaveLength(5);
});

it('stays inside its unit box', () => {
  for (const stroke of WORK_STROKES) for (const [x, y] of stroke) {
    expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(1);
    expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(1);
  }
});

it('writes the full stop last, right of the k', () => {
  const dot = workSlice(1).at(-1)!;
  dot.forEach(([x]) => expect(x).toBeGreaterThan(0.9));
});

it('is a wide word, like Hello', () => {
  expect(WORK_ASPECT).toBeGreaterThanOrEqual(1.8);
  expect(WORK_ASPECT).toBeLessThanOrEqual(3.6);
});

it('is in the middle of the word halfway through', () => {
  const nib = workSlice(0.5).at(-1)!.at(-1)!;
  expect(nib[0]).toBeGreaterThan(0.25);
  expect(nib[0]).toBeLessThan(0.75);
});
