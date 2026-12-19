/*
 * Handwriting as paths (spec 2026-12-19): hand-placed control points, smoothed with
 * Catmull-Rom, written out by arc length so a quill can follow the nib. Shared by the
 * intro's "Hello" (hello.ts) and the Work section's "work." (work-word.ts).
 */

export type Pt = [x: number, y: number];

const SAMPLES = 6;

/** Catmull-Rom through the control points, SAMPLES points per span, kept inside the unit box. */
export function smooth(points: Pt[]): Pt[] {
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

const segment = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export type Script = {
  strokes: ReadonlyArray<ReadonlyArray<Pt>>;
  /** What the pen has written at fraction k (0..1) of the word's arc length; the last point is the nib. */
  slice(k: number): Pt[][];
};

export function makeScript(control: Pt[][]): Script {
  const strokes = control.map(smooth);
  const lengths = strokes.map((stroke) => stroke.slice(1).reduce((sum, p, i) => sum + segment(stroke[i], p), 0));
  const total = lengths.reduce((a, b) => a + b, 0);
  return {
    strokes,
    slice(k) {
      if (k <= 0) return [];
      let left = Math.min(1, k) * total;
      const out: Pt[][] = [];
      for (let s = 0; s < strokes.length; s++) {
        const stroke = strokes[s];
        if (left >= lengths[s]) {
          out.push(stroke.map(([x, y]) => [x, y]));
          left -= lengths[s];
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
    },
  };
}
