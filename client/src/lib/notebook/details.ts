import type { Pen } from './draw';
import { NOTES } from './italian';
import { add, boxOf, circle, dashed, f, frame, poly, shade, stroke, text, type P } from './studies';

/*
 * The small things a notebook page is full of (owner review, 2026-12-20: "about 40–45% more
 * detail on every page"): magnified insets, dimension lines, a scale in braccia, a key, a coin,
 * a wind rose, a server cabinet. And the hardware of the long sheet: the eye a cord ties to and
 * the pulley it leaves from, so the cord the margin carries (components/layout/sheet-thread.tsx)
 * reads as part of each drawing. Same pen and order as studies.ts.
 */

/**
 * Where the cord enters a drawing: a ring on a short shank, screwed to what is below it.
 * The ring's centre is the port (stages.ts PORTS).
 */
export function eye(pen: Pen, x: number, y: number, shank = 12) {
  const g = pen.g({ 'data-port': 'in' });
  pen.el('circle', { cx: x, cy: y, r: 7, fill: 'none', stroke: pen.ink, 'stroke-width': 1.3 }, g);
  pen.el('circle', { cx: x, cy: y, r: 4.2, fill: 'none', stroke: pen.ink, 'stroke-width': 0.5 }, g);
  stroke(pen, g, `M${x - 1.6} ${y + 7}V${y + 7 + shank} M${x + 1.6} ${y + 7}V${y + 7 + shank} M${x - 6} ${y + 7 + shank}h12`, 0.8);
  shade(pen, g, `M${x + 1} ${y - 7}A7 7 0 0 1 ${x + 1} ${y + 7}V${y + 4}A4 4 0 0 0 ${x + 1} ${y - 4}Z`, { x: x - 1, y: y - 8, w: 9, h: 16 }, { gap: 1.4, angle: 70, len: [3, 5], width: 0.4 });
}

/**
 * Where the cord leaves a drawing: a grooved pulley hung from `from` by a fork, the cord
 * running off its right side, straight down through the port (x + r, y + r * 1.6).
 * Returns the port.
 */
export function hanger(pen: Pen, from: P, x: number, y: number, r = 11): P {
  const g = pen.g({ 'data-port': 'out' });
  // The fork from the drawing to the pulley's axle.
  stroke(pen, g, `M${f(from)}L${x} ${y} M${f(add(from, [-3, 0]))}L${x - 3} ${y - r - 2} M${f(add(from, [3, 0]))}L${x + 3} ${y - r - 2}`, 0.7);
  const wheel = circle(x, y, r);
  shade(pen, g, wheel, { x: x - r, y: y - r, w: 2 * r, h: 2 * r }, { gap: 1.7, len: [3, 6], width: 0.45, mask: pen.crescent(x, y, r + 1, -r * 0.4, -r * 0.4, 1.02) });
  pen.el('circle', { cx: x, cy: y, r, fill: 'none', stroke: pen.ink, 'stroke-width': 1.2 }, g);
  pen.el('circle', { cx: x, cy: y, r: r - 3, fill: 'none', stroke: pen.ink, 'stroke-width': 0.5 }, g);
  pen.el('circle', { cx: x, cy: y, r: 2.2, fill: pen.ink }, g);
  // The cord's first stretch: over the top, down the right side, to the port.
  const port: P = [x + r, y + r * 1.6];
  stroke(pen, g, `M${x - r * 0.7} ${y - r * 0.7}A${r} ${r} 0 0 1 ${x + r} ${y}V${port[1]}`, 1.1);
  stroke(pen, g, `M${x - r * 0.7 + 2} ${y - r * 0.7 + 1}A${r - 2} ${r - 2} 0 0 1 ${x + r - 2} ${y + 1}`, 0.4);
  return port;
}

/**
 * A magnified detail: a lens circle at (cx, cy) whose inside `draw` fills (its own origin
 * is the lens centre), joined to the spot it magnifies by two tangent leader lines.
 */
export function inset(pen: Pen, cx: number, cy: number, r: number, spot: P, draw: (g: Element) => void, label?: string) {
  const c0 = pen.g({ class: 'c0', opacity: 0.55 });
  const sr = Math.max(6, r * 0.18);
  pen.el('circle', { cx: spot[0], cy: spot[1], r: sr, fill: 'none', stroke: pen.ink, 'stroke-width': 0.6, 'stroke-dasharray': '2 3' }, c0);
  // Outer tangents of the two circles.
  const dx = cx - spot[0];
  const dy = cy - spot[1];
  const d = Math.hypot(dx, dy);
  const base = Math.atan2(dy, dx);
  const a = Math.acos((r - sr) / d);
  let leaders = '';
  for (const sg of [-1, 1]) {
    const t = base + Math.PI - sg * (Math.PI - a);
    leaders += `M${f([spot[0] + Math.cos(t) * sr, spot[1] + Math.sin(t) * sr])}L${f([cx + Math.cos(t) * r, cy + Math.sin(t) * r])}`;
  }
  stroke(pen, c0, leaders, 0.45);
  const clip = pen.clip((c) => pen.el('circle', { cx, cy, r: r - 2 }, c));
  const inner = pen.g({ 'clip-path': `url(#${clip})` });
  draw(pen.g({ transform: `translate(${cx},${cy})` }, inner));
  pen.el('circle', { cx, cy, r, fill: 'none', stroke: pen.ink, 'stroke-width': 1.2 });
  pen.el('circle', { cx, cy, r: r + 4, fill: 'none', stroke: pen.ink, 'stroke-width': 0.5 });
  if (label) pen.label(cx + r * 0.72, cy - r * 0.72, label, 13);
}

/** A dimension line between a and b, set `off` to their left (seen from a), its length lettered. */
export function dimension(pen: Pen, a: P, b: P, off: number, label: string, size = 11) {
  const g = pen.g({ opacity: 0.85 });
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const u: P = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  const n: P = [u[1], -u[0]];
  const a1 = add(a, n, off);
  const b1 = add(b, n, off);
  // Extension lines, the line itself, slashes at the ends as Renaissance draughtsmen made them.
  let d = `M${f(add(a, n, off * 0.15))}L${f(add(a, n, off * 1.15))} M${f(add(b, n, off * 0.15))}L${f(add(b, n, off * 1.15))} M${f(a1)}L${f(b1)}`;
  for (const p of [a1, b1]) d += `M${f(add(add(p, u, -4), n, -4))}L${f(add(add(p, u, 4), n, 4))}`;
  stroke(pen, g, d, 0.5);
  const mid = add(a1, [b1[0] - a1[0], b1[1] - a1[1]], 0.5);
  let ang = (Math.atan2(u[1], u[0]) * 180) / Math.PI;
  if (ang > 90 || ang < -90) ang += 180;
  const at = add(mid, n, Math.sign(off || 1) * 4);
  text(pen, pen.g({ transform: `rotate(${ang.toFixed(1)},${at[0].toFixed(1)},${at[1].toFixed(1)})` }), at[0] - label.length * size * 0.2, at[1], label, size, 0.75);
}

/** A scale bar in braccia: `n` parts, alternately hatched, numbered at its ends and middle. */
export function scaleBar(pen: Pen, x: number, y: number, len: number, n = 6, withNote = true) {
  const g = pen.g();
  const seg = len / n;
  for (let i = 0; i < n; i++) {
    const r: P[] = [[x + i * seg, y], [x + (i + 1) * seg, y], [x + (i + 1) * seg, y + 7], [x + i * seg, y + 7]];
    if (i % 2 === 0) shade(pen, g, poly(r), boxOf(r, 0), { gap: 1.5, angle: 60, len: [3, 6], width: 0.45 });
  }
  stroke(pen, g, `M${x} ${y}h${len}v7h${-len}z`, 0.8);
  let ticks = '';
  for (let i = 0; i <= n; i++) ticks += `M${x + i * seg} ${y - (i % 3 === 0 ? 5 : 3)}V${y}`;
  stroke(pen, g, ticks, 0.6);
  for (const [i, s] of [[0, '0'], [n / 2, String(n / 2)], [n, String(n)]] as const) text(pen, g, x + i * seg - 3, y - 8, s, 10, 0.75);
  if (withNote) text(pen, g, x + len + 10, y + 7, NOTES.scale, 11, 0.6);
}

/** One key of a keyboard, enlarged: a block seen from above left, its letter on the cap. */
export function keycap(pen: Pen, x: number, y: number, s: number, letter: string, note: string = NOTES.key) {
  const g = frame(pen, x, y, s / 40);
  const top: P[] = [[0, 0], [40, 0], [48, -10], [8, -10]];
  const front: P[] = [[0, 0], [40, 0], [44, 18], [-4, 18]];
  const side: P[] = [[40, 0], [48, -10], [52, 8], [44, 18]];
  shade(pen, g, poly(side), boxOf(side), { gap: 1.6, angle: 75, len: [3, 6], width: 0.45 });
  shade(pen, g, poly(front), boxOf(front), { gap: 2.4, angle: 20, len: [4, 8], width: 0.4, opacity: 0.6 });
  stroke(pen, g, `${poly(top)}${poly(front)}${poly(side)}`, 1);
  stroke(pen, g, 'M5 -2L39 -2L45 -8L11 -8Z', 0.45);
  text(pen, g, 24 - letter.length * 2.6, -2.5, letter, 9, 1);
  const c0 = pen.g({ class: 'c0', opacity: 0.5 }, g);
  dashed(pen, c0, 'M-14 18H66 M20 -26V34', 0.4, '6 3 1 3');
  text(pen, g, -10, 40, note, 11 * (40 / s), 0.6);
}

/** Curly braces as a lettering study: each curl laid out on its compass circle. */
export function braces(pen: Pen, cx: number, cy: number, h: number) {
  const g = pen.g();
  const c0 = pen.g({ class: 'c0', opacity: 0.5 });
  const k = h / 100;
  const one = (x: number, dir: 1 | -1) => {
    const X = (v: number) => x + dir * v * k;
    const Y = (v: number) => cy + v * k;
    const d = `M${X(16)} ${Y(-50)}C${X(2)} ${Y(-50)} ${X(2)} ${Y(-40)} ${X(2)} ${Y(-26)}S${X(2)} ${Y(-4)} ${X(-10)} ${Y(0)}C${X(2)} ${Y(4)} ${X(2)} ${Y(14)} ${X(2)} ${Y(26)}S${X(2)} ${Y(50)} ${X(16)} ${Y(50)}`;
    stroke(pen, g, d, 2.2);
    stroke(pen, g, d, 0.6, { transform: `translate(${dir * 2.5},0)` });
    for (const v of [-38, 38]) pen.el('circle', { cx: X(12), cy: Y(v), r: 12 * k, fill: 'none', stroke: pen.ink, 'stroke-width': 0.4, 'stroke-dasharray': '2 3' }, c0);
    pen.el('circle', { cx: X(-10), cy: Y(0), r: 2, fill: pen.ink }, g);
  };
  one(cx - 26 * k, 1);
  one(cx + 26 * k, -1);
  dashed(pen, c0, `M${cx - 50 * k} ${cy}H${cx + 50 * k} M${cx} ${cy - 60 * k}V${cy + 60 * k}`, 0.4, '6 3 1 3');
  stroke(pen, c0, `M${cx - 40 * k} ${cy - 50 * k}H${cx + 40 * k} M${cx - 40 * k} ${cy + 50 * k}H${cx + 40 * k}`, 0.4);
  text(pen, g, cx - 4, cy + 4, '·', 14, 0.8);
  text(pen, g, cx - 52 * k, cy + 74 * k, NOTES.braces, 11.5);
}

/** A florin, face and edge: beaded rim, a lily struck in the middle. */
export function coin(pen: Pen, cx: number, cy: number, r: number) {
  const g = pen.g();
  shade(pen, g, circle(cx, cy, r), { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r }, { gap: 1.8, len: [3, 6], width: 0.4, mask: pen.crescent(cx, cy, r + 1, -r * 0.35, -r * 0.35, 1.02) });
  pen.el('circle', { cx, cy, r, fill: 'none', stroke: pen.ink, 'stroke-width': 1.2 }, g);
  pen.el('circle', { cx, cy, r: r * 0.82, fill: 'none', stroke: pen.ink, 'stroke-width': 0.5 }, g);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    pen.el('circle', { cx: cx + Math.cos(a) * r * 0.91, cy: cy + Math.sin(a) * r * 0.91, r: 0.9, fill: pen.ink, opacity: 0.8 }, g);
  }
  const s = r * 0.5;
  stroke(pen, g, `M${cx} ${cy + s}V${cy - s * 0.9} M${cx} ${cy - s * 0.2}C${cx - s * 0.2} ${cy - s} ${cx - s * 0.9} ${cy - s * 0.7} ${cx - s * 0.7} ${cy - s * 0.1}C${cx - s * 0.5} ${cy + s * 0.2} ${cx - s * 0.2} ${cy} ${cx} ${cy - s * 0.2}C${cx + s * 0.2} ${cy} ${cx + s * 0.5} ${cy + s * 0.2} ${cx + s * 0.7} ${cy - s * 0.1}C${cx + s * 0.9} ${cy - s * 0.7} ${cx + s * 0.2} ${cy - s} ${cx} ${cy - s * 0.2} M${cx - s * 0.5} ${cy + s * 0.25}H${cx + s * 0.5}`, 0.9);
  // Its edge, beside it.
  const ex = cx + r * 1.6;
  stroke(pen, g, `M${ex - 3} ${cy - r}h6v${2 * r}h-6z`, 0.9);
  let milled = '';
  for (let y = cy - r + 3; y < cy + r; y += 3) milled += `M${ex - 3} ${y}h6`;
  stroke(pen, g, milled, 0.4);
  text(pen, g, cx - r, cy + r + 18, NOTES.coin, 11);
}

/** A wind rose of eight winds, each point half hatched, the winds lettered. */
export function windRose(pen: Pen, cx: number, cy: number, r: number) {
  const g = pen.g();
  pen.el('circle', { cx, cy, r: r * 1.08, fill: 'none', stroke: pen.ink, 'stroke-width': 0.5, 'stroke-dasharray': '2 3' }, pen.g({ class: 'c0', opacity: 0.55 }));
  const winds = ['T', 'G', 'L', 'S', 'O', 'L', 'P', 'M'];
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 4;
    const len = i % 2 ? r * 0.62 : r;
    const w = r * 0.13;
    const tip: P = [cx + Math.cos(a) * len, cy + Math.sin(a) * len];
    const l: P = [cx + Math.cos(a - Math.PI / 2) * w, cy + Math.sin(a - Math.PI / 2) * w];
    const rr: P = [cx + Math.cos(a + Math.PI / 2) * w, cy + Math.sin(a + Math.PI / 2) * w];
    const half: P[] = [[cx, cy], tip, rr];
    shade(pen, g, poly(half), boxOf(half), { gap: 1.5, angle: 60, len: [3, 6], width: 0.4 });
    stroke(pen, g, poly([[cx, cy], l, tip, rr]), 0.8);
    text(pen, g, cx + Math.cos(a) * (len + 10) - 3, cy + Math.sin(a) * (len + 10) + 4, winds[i], 10, 0.85);
  }
  pen.el('circle', { cx, cy, r: r * 0.16, fill: 'none', stroke: pen.ink, 'stroke-width': 0.8 }, g);
  text(pen, g, cx - r, cy + r + 26, NOTES.winds, 11);
}

/** A server cabinet as a chest of drawers: lights for knobs, vents hatched, seen from the left. */
export function rack(pen: Pen, x: number, y: number, w: number, h: number, drawers = 5) {
  const g = pen.g();
  const dpt: P = [w * 0.28, -w * 0.18];
  const side: P[] = [[x + w, y], add([x + w, y], dpt), add([x + w, y + h], dpt), [x + w, y + h]];
  const top: P[] = [[x, y], [x + w, y], add([x + w, y], dpt), add([x, y], dpt)];
  shade(pen, g, poly(side), boxOf(side), { gap: 1.8, angle: 78, len: [5, 9], width: 0.45 });
  stroke(pen, g, `M${x} ${y}h${w}v${h}h${-w}z${poly(side)}${poly(top)}`, 1.1);
  const dh = h / drawers;
  let lines = '';
  for (let i = 0; i < drawers; i++) {
    const yy = y + i * dh;
    lines += `M${x + 5} ${yy + 4}h${w - 10}v${dh - 8}h${-(w - 10)}z`;
    for (let j = 0; j < 5; j++) lines += `M${x + w * 0.45 + j * 5} ${yy + dh * 0.35}v${dh * 0.3}`;
    pen.el('circle', { cx: x + 14, cy: yy + dh / 2, r: 2.2, fill: 'none', stroke: pen.ink, 'stroke-width': 0.8 }, g);
    pen.el('circle', { cx: x + 22, cy: yy + dh / 2, r: 1.4, fill: pen.ink, opacity: 0.8 }, g);
  }
  stroke(pen, g, lines, 0.55);
  // Feet, and the cords that leave it for the network.
  stroke(pen, g, `M${x + 4} ${y + h}v6h8v-6 M${x + w - 12} ${y + h}v6h8v-6`, 0.8);
  stroke(pen, g, `M${x + w + dpt[0] * 0.5} ${y + h * 0.3 + dpt[1] * 0.5}c18 -6 26 -30 46 -40 M${x + w + dpt[0] * 0.5} ${y + h * 0.55 + dpt[1] * 0.5}c22 0 34 -24 58 -26`, 0.6);
  text(pen, g, x - 4, y + h + 26, NOTES.rack, 11.5);
}

/** A belt over two wheels: their two outer tangents, the cord's twist marked along each. */
export function belt(pen: Pen, a: P, ra: number, b: P, rb: number) {
  const g = pen.g();
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.hypot(dx, dy);
  const base = Math.atan2(dy, dx);
  const t = Math.acos((ra - rb) / d);
  let lines = '';
  for (const sg of [-1, 1]) {
    const ang = base + sg * t;
    const p: P = [a[0] + Math.cos(ang) * ra, a[1] + Math.sin(ang) * ra];
    const q: P = [b[0] + Math.cos(ang) * rb, b[1] + Math.sin(ang) * rb];
    lines += `M${f(p)}L${f(q)}`;
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const u: P = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
    for (let s = 8; s < L - 4; s += 9) lines += `M${f(add(add(p, u, s - 2), [-u[1], u[0]], -1.6))}L${f(add(add(p, u, s + 2), [-u[1], u[0]], 1.6))}`;
  }
  stroke(pen, g, lines, 0.7);
}
