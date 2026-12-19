import { clamp, lerp } from '@/lib/scroll-stage';
import { makeRng } from './rng';
import type { Pt } from './script';

/** Iron-gall ink, faded to brown: the colour of every handwritten word on the site. */
export const IRON_GALL = '#33210f';

export type InkBox = { x: number; y: number; w: number; h: number };

export type InkSegment = { x1: number; y1: number; x2: number; y2: number; width: number };

/** The strokes as short ink segments in the box: thick on downstrokes, hairline on upstrokes. */
export function inkSegments(strokes: ReadonlyArray<ReadonlyArray<Pt>>, box: InkBox): InkSegment[] {
  const at = ([px, py]: Pt): Pt => [box.x + px * box.w, box.y + py * box.h];
  const thick = box.h * 0.042, thin = box.h * 0.008;
  const out: InkSegment[] = [];
  for (const stroke of strokes) {
    for (let i = 1; i < stroke.length; i++) {
      const [x1, y1] = at(stroke[i - 1]), [x2, y2] = at(stroke[i]);
      const down = clamp((y2 - y1) / (Math.hypot(x2 - x1, y2 - y1) || 1));
      out.push({ x1, y1, x2, y2, width: lerp(thin, thick, down) });
    }
  }
  return out;
}

/**
 * Write strokes (unit-box points) into a box in iron-gall ink: thick on downstrokes, hairline
 * on upstrokes. Shared by the intro's Hello (candle-scene.ts) and the Work section's "work.".
 */
export function drawInk(c: CanvasRenderingContext2D, strokes: Pt[][], box: InkBox, ink: string = IRON_GALL): void {
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // Opaque ink: segments overlap at their round caps, and any transparency would bead.
  c.strokeStyle = ink;
  for (const { x1, y1, x2, y2, width } of inkSegments(strokes, box)) {
    c.lineWidth = width;
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  c.restore();
}

/**
 * A goose quill: hollow barrel and cut nib, a rachis curving to the tip, and the vane as
 * hundreds of fine barbs, wider on the outer side, with a few splits, down at the base.
 */
export function drawQuill(c: CanvasRenderingContext2D, x: number, y: number, angle: number, len: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  // Local frame: nib at the origin, the shaft runs along +x, bending gently towards -y.
  const bend = (u: number) => -len * 0.05 * u * u;
  const { rnd } = makeRng(57);
  const hair = Math.max(0.45, len * 0.0028);
  c.lineCap = 'round';
  for (const side of [-1, 1] as const) {
    const width = side < 0 ? 0.13 : 0.07;
    for (let i = 0; i < 110; i++) {
      const u = 0.3 + (i / 110) * 0.7;
      // Vane profile: rises from the down, fullest past the middle, rounds off at the tip.
      const profile = Math.sin(Math.PI * Math.min(1, (u - 0.28) / 0.74)) ** 0.7;
      const split = rnd() < 0.04 ? 0.55 : 1;
      const bl = len * width * profile * split * (0.92 + rnd() * 0.12);
      const px = len * u, py = bend(u);
      const tone = side < 0 ? 228 - rnd() * 30 : 200 - rnd() * 40;
      c.strokeStyle = `rgba(${tone},${tone - 8},${tone - 26},.72)`;
      c.lineWidth = hair;
      c.beginPath();
      c.moveTo(px, py);
      c.quadraticCurveTo(px + bl * 0.15, py + side * bl * 0.5, px + bl * 0.55, py + side * bl);
      c.stroke();
    }
  }
  // Down at the base of the vane.
  for (let i = 0; i < 26; i++) {
    const u = 0.22 + rnd() * 0.1, a = (rnd() - 0.5) * 2.6, r = len * (0.02 + rnd() * 0.04);
    c.strokeStyle = 'rgba(235,228,212,.35)';
    c.lineWidth = hair;
    c.beginPath(); c.moveTo(len * u, bend(u)); c.lineTo(len * u + Math.cos(a) * r, bend(u) + Math.sin(a) * r); c.stroke();
  }
  // The rachis, tapering to the tip.
  for (let k = 0; k < 3; k++) {
    c.strokeStyle = k === 0 ? 'rgba(90,76,56,.6)' : 'rgba(236,228,206,.9)';
    c.lineWidth = Math.max(0.6, len * (0.009 - k * 0.003));
    c.beginPath();
    c.moveTo(len * 0.06, 0);
    for (let u = 0.1; u <= 1; u += 0.1) c.lineTo(len * u, bend(u) - k * 0.3);
    c.stroke();
  }
  // The barrel: horn-coloured, translucent, cut to a nib stained with ink.
  const barrel = c.createLinearGradient(0, -len * 0.012, 0, len * 0.012);
  barrel.addColorStop(0, 'rgba(240,226,190,.95)');
  barrel.addColorStop(1, 'rgba(150,126,86,.95)');
  c.fillStyle = barrel;
  c.beginPath();
  c.moveTo(len * 0.02, 0);
  c.quadraticCurveTo(len * 0.06, -len * 0.011, len * 0.24, -len * 0.01);
  c.lineTo(len * 0.24, len * 0.01);
  c.quadraticCurveTo(len * 0.06, len * 0.011, len * 0.02, 0);
  c.fill();
  c.fillStyle = IRON_GALL;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(len * 0.07, -len * 0.009); c.lineTo(len * 0.07, len * 0.009); c.closePath(); c.fill();
  c.restore();
}
