import { makeScript, type Pt } from './script';

/*
 * "work." in the copperplate hand of the intro's Hello (spec 2026-12-19-work-prints-and-page-drawings):
 * w, o, r, k and the full stop, one stroke each, joined by their exit hairlines.
 *
 * Control points are placed in square units (x and y on one scale, baseline 0.72, x-height 0.5,
 * ascender 0.06) and then fitted into the unit box, so the word keeps its true proportions:
 * draw it into a box WORK_ASPECT times wider than tall.
 */
const RAW: Pt[][] = [
  // w: an entry hook, two pointed valleys, and a small loop at the top of the last stem.
  [
    [0.05, 0.58], [0.09, 0.5], [0.13, 0.51],
    [0.12, 0.6], [0.115, 0.69], [0.14, 0.72], [0.19, 0.7], [0.24, 0.6], [0.27, 0.5],
    [0.26, 0.6], [0.265, 0.69], [0.29, 0.72], [0.34, 0.7], [0.39, 0.6], [0.42, 0.5],
    [0.41, 0.48], [0.395, 0.52], [0.42, 0.55], [0.47, 0.53], [0.52, 0.5],
  ],
  // o: anticlockwise from the top, closed with a little loop that runs on to the r.
  [
    [0.66, 0.5], [0.6, 0.52], [0.56, 0.6], [0.565, 0.69], [0.6, 0.72], [0.65, 0.7],
    [0.68, 0.62], [0.675, 0.54], [0.66, 0.5], [0.67, 0.53], [0.72, 0.53], [0.77, 0.5],
  ],
  // r: up to a small flag, down the stem, back up over the shoulder and out.
  [
    [0.78, 0.52], [0.82, 0.47], [0.85, 0.45], [0.86, 0.48], [0.84, 0.51], [0.83, 0.6], [0.82, 0.72],
    [0.84, 0.62], [0.88, 0.53], [0.92, 0.5], [0.95, 0.52], [0.96, 0.58], [0.99, 0.62], [1.03, 0.6],
  ],
  // k: a tall looped ascender, the stem, a small looped arm, and the leg kicking out.
  [
    [1.04, 0.62], [1.1, 0.42], [1.15, 0.22], [1.17, 0.1], [1.16, 0.06], [1.13, 0.09], [1.11, 0.25],
    [1.09, 0.45], [1.07, 0.6], [1.06, 0.72],
    [1.08, 0.62], [1.12, 0.53], [1.17, 0.5], [1.2, 0.52], [1.19, 0.57], [1.14, 0.6], [1.12, 0.6],
    [1.16, 0.62], [1.18, 0.69], [1.21, 0.72], [1.26, 0.7], [1.3, 0.66],
  ],
  // The full stop: a tight round loop on the baseline.
  [[1.38, 0.665], [1.36, 0.675], [1.358, 0.695], [1.375, 0.712], [1.395, 0.705], [1.4, 0.685], [1.385, 0.668], [1.375, 0.675]],
];

const PAD = 0.03;
const xs = RAW.flat().map(([x]) => x), ys = RAW.flat().map(([, y]) => y);
const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
const fit = ([x, y]: Pt): Pt => [PAD + (1 - 2 * PAD) * (x - minX) / (maxX - minX), PAD + (1 - 2 * PAD) * (y - minY) / (maxY - minY)];

/** Width over height of the box "work." is drawn into. */
export const WORK_ASPECT = (maxX - minX) / (maxY - minY);

const script = makeScript(RAW.map((stroke) => stroke.map(fit)));
export const WORK_STROKES = script.strokes;
export const workSlice = script.slice;
