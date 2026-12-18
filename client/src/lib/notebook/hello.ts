/*
 * The quill's "Hello" (spec 2026-12-19-notebook-site-design.md, intro step 4): drawn as
 * paths, not set in a font, so the quill can write it stroke by stroke. A copperplate hand
 * in the Tangerine spirit: a capital H in three strokes, then e-l-l-o in one.
 *
 * Unit box: x 0..1 across the word, y 0..1 down, baseline at 0.72, x-height at 0.5.
 * The word box is about 2.6 times wider than tall, so a round letter is narrow in x.
 */

export type Pt = [x: number, y: number];

// Hand-placed control points, smoothed below with Catmull-Rom.
const CONTROL: Pt[][] = [
  // H: left stem, from a small entry hook down to the baseline and a kick.
  [[0.16, 0.14], [0.135, 0.09], [0.125, 0.2], [0.11, 0.4], [0.095, 0.58], [0.08, 0.7], [0.06, 0.75], [0.04, 0.72]],
  // H: right stem.
  [[0.27, 0.06], [0.258, 0.22], [0.245, 0.42], [0.232, 0.6], [0.222, 0.72]],
  // H: the crossbar, swung from the left with a loop over the right stem.
  [[0.03, 0.5], [0.08, 0.44], [0.16, 0.42], [0.24, 0.4], [0.29, 0.34], [0.275, 0.3], [0.25, 0.35]],
  // e-l-l-o, one stroke: entry, e loop, two tall l loops, the o, an exit flourish.
  [
    [0.25, 0.71], [0.29, 0.68],
    [0.34, 0.6], [0.36, 0.52], [0.345, 0.48], [0.32, 0.52], [0.31, 0.62], [0.325, 0.71], [0.36, 0.72], [0.4, 0.67],
    [0.45, 0.48], [0.475, 0.26], [0.48, 0.1], [0.468, 0.05], [0.452, 0.1], [0.448, 0.32], [0.445, 0.56], [0.455, 0.7], [0.49, 0.72], [0.53, 0.66],
    [0.58, 0.46], [0.6, 0.25], [0.605, 0.1], [0.592, 0.05], [0.577, 0.1], [0.572, 0.32], [0.57, 0.56], [0.58, 0.7], [0.615, 0.72], [0.655, 0.64],
    [0.69, 0.53], [0.725, 0.5], [0.752, 0.54], [0.757, 0.63], [0.738, 0.71], [0.705, 0.72], [0.688, 0.64], [0.703, 0.54], [0.735, 0.5],
    [0.78, 0.49], [0.84, 0.45], [0.9, 0.38], [0.96, 0.3],
  ],
];

const SAMPLES = 6;

/** Catmull-Rom through the control points, SAMPLES points per span. */
function smooth(points: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
    for (let s = 0; s < SAMPLES; s++) {
      const t = s / SAMPLES, t2 = t * t, t3 = t2 * t;
      const at = (k: 0 | 1) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      out.push([Math.min(1, Math.max(0, at(0))), Math.min(1, Math.max(0, at(1)))]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

export const HELLO_STROKES: ReadonlyArray<ReadonlyArray<Pt>> = CONTROL.map(smooth);

const segment = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const STROKE_LENGTHS = HELLO_STROKES.map((stroke) => stroke.slice(1).reduce((sum, p, i) => sum + segment(stroke[i], p), 0));
const TOTAL = STROKE_LENGTHS.reduce((a, b) => a + b, 0);

/** What the quill has written at fraction k (0..1) of the word's arc length; the last point is the nib. */
export function strokeSlice(k: number): Pt[][] {
  if (k <= 0) return [];
  let left = Math.min(1, k) * TOTAL;
  const out: Pt[][] = [];
  for (let s = 0; s < HELLO_STROKES.length; s++) {
    const stroke = HELLO_STROKES[s];
    if (left >= STROKE_LENGTHS[s]) {
      out.push(stroke.map(([x, y]) => [x, y]));
      left -= STROKE_LENGTHS[s];
      continue;
    }
    const part: Pt[] = [[stroke[0][0], stroke[0][1]]];
    for (let i = 1; i < stroke.length && left > 0; i++) {
      const d = segment(stroke[i - 1], stroke[i]);
      if (d <= left) { part.push([stroke[i][0], stroke[i][1]]); left -= d; continue; }
      const f = left / d;
      part.push([stroke[i - 1][0] + (stroke[i][0] - stroke[i - 1][0]) * f, stroke[i - 1][1] + (stroke[i][1] - stroke[i - 1][1]) * f]);
      left = 0;
    }
    out.push(part);
    break;
  }
  return out;
}
