/*
 * The quill's "Hello" (spec 2026-12-19-notebook-site-design.md, intro step 4): drawn as
 * paths, not set in a font, so the quill can write it stroke by stroke. A copperplate hand
 * in the Tangerine spirit: a capital H in three strokes, then e-l-l-o in one.
 *
 * Unit box: x 0..1 across the word, y 0..1 down, baseline at 0.72, x-height at 0.5.
 * The word box is about 2.6 times wider than tall, so a round letter is narrow in x.
 */

import { makeScript, type Pt } from './script';

export type { Pt };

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

const script = makeScript(CONTROL);

export const HELLO_STROKES = script.strokes;

/** What the quill has written at fraction k (0..1) of the word's arc length; the last point is the nib. */
export const strokeSlice = script.slice;
