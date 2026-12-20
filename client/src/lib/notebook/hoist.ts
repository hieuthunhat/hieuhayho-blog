import type { Pen } from './draw';
import { NOTES } from './italian';
import { add, boxOf, circle, dashed, f, frame, poly, shade, stroke, text, type P } from './studies';

/*
 * The seam between two sheets (owner review, 2026-12-20, second round: "this stretch lacks
 * detail and the strokes are cut between the two pages; make the link creative, beautiful and
 * about 40% more detailed"). Between About and Experience the About photo is carried down to
 * the next page; here the notebook draws how: the two sheets sewn together, a hoist on an
 * A-frame lowering a framed picture by a block and tackle, and the picture's flight as a
 * motion study. Plus the small things added to the About and Experience drawings: a candle,
 * reading spectacles, an open book, a ratchet, a pendulum, a key. Same pen and order as
 * studies.ts: construction, outlines, hatching away from the light (upper left), notes.
 */

/** The two sheets sewn together along y: a fold line, cross stitches, the needle and its thread. */
export function stitches(pen: Pen, x0: number, x1: number, y: number) {
  const c0 = pen.g({ class: 'c0', opacity: 0.55 });
  dashed(pen, c0, `M${x0 - 30} ${y}H${x1 + 30}`, 0.45, '6 3 1 3');
  const g = pen.g();
  let d = '';
  let n = 0;
  for (let x = x0; x <= x1; x += 26, n++) {
    const w = 5 + pen.jr(0.6);
    d += `M${(x - w).toFixed(1)} ${(y - 6 + pen.jr(0.6)).toFixed(1)}L${(x + w).toFixed(1)} ${(y + 6 + pen.jr(0.6)).toFixed(1)}`;
    d += `M${(x + w).toFixed(1)} ${(y - 6 + pen.jr(0.6)).toFixed(1)}L${(x - w).toFixed(1)} ${(y + 6 + pen.jr(0.6)).toFixed(1)}`;
    for (const [hx, hy] of [[x - w, y - 6], [x + w, y - 6], [x - w, y + 6], [x + w, y + 6]]) {
      pen.el('circle', { cx: hx.toFixed(1), cy: hy, r: 0.9, fill: pen.ink, opacity: 0.6 }, g);
    }
    // Every fourth stitch is pulled tighter: the paper puckers either side of it.
    if (n % 4 === 2) d += `M${x - 12} ${y - 11}q4 -2 8 0 M${x + 4} ${y + 11}q4 2 8 0`;
  }
  stroke(pen, g, d, 0.9);
  // The thread leaves the last stitch in a loose loop to the needle's eye.
  const end = x1 + 6;
  stroke(pen, g, `M${end} ${y + 6}C${end + 30} ${y + 34} ${end + 70} ${y + 30} ${end + 64} ${y + 6}S${end + 40} ${y - 30} ${end + 76} ${y - 26}`, 0.7);
  // The needle, lying across the fold, its eye open.
  const needle = `M${end + 70} ${y - 22}L${end + 150} ${y - 48}L${end + 152} ${y - 44}Z`;
  shade(pen, g, needle, boxOf([[end + 70, y - 48], [end + 152, y - 22]]), { gap: 1.2, angle: 70, len: [3, 5], width: 0.4 });
  stroke(pen, g, needle, 0.9);
  pen.el('ellipse', { cx: end + 140, cy: y - 43, rx: 4, ry: 1.3, transform: `rotate(-18,${end + 140},${y - 43})`, fill: 'none', stroke: pen.ink, 'stroke-width': 0.6 }, g);
  text(pen, g, x0, y - 16, NOTES.seam, 12, 0.65);
  text(pen, g, x1 - 60, y + 26, NOTES.needle, 11, 0.55);
}

/** A beam of timber from x0 to x1 at y: hatched underside, grain, pegs. */
export function beam(pen: Pen, x0: number, x1: number, y: number, h = 16) {
  const g = pen.g();
  const r: P[] = [[x0, y], [x1, y], [x1, y + h], [x0, y + h]];
  shade(pen, g, poly([[x0, y + h * 0.45], [x1, y + h * 0.45], [x1, y + h], [x0, y + h]]), boxOf(r, 0), { gap: 1.8, angle: 80, len: [3, 7], width: 0.45 });
  stroke(pen, g, poly(r), 1.1);
  let grain = '';
  for (let i = 0; i < 6; i++) {
    const yy = y + 3 + i * (h - 6) / 5;
    const a = x0 + 20 + pen.rnd() * 60;
    grain += `M${a.toFixed(1)} ${yy.toFixed(1)}Q${((a + x1) / 2).toFixed(1)} ${(yy + pen.jr(2)).toFixed(1)} ${(x1 - 20 - pen.rnd() * 80).toFixed(1)} ${yy.toFixed(1)}`;
  }
  stroke(pen, g, grain, 0.35, { opacity: 0.7 });
  // A knot in the grain.
  pen.el('ellipse', { cx: x0 + (x1 - x0) * 0.62, cy: y + h / 2, rx: 7, ry: 3, fill: 'none', stroke: pen.ink, 'stroke-width': 0.5 }, g);
  for (const x of [x0 + 14, x1 - 14]) pen.el('circle', { cx: x, cy: y + h / 2, r: 2.4, fill: 'none', stroke: pen.ink, 'stroke-width': 0.8 }, g);
}

/** A grooved sheave on its axle; shaded on the side away from the light. */
function sheave(pen: Pen, g: Element, cx: number, cy: number, r: number) {
  shade(pen, g, circle(cx, cy, r), { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r }, { gap: 1.5, len: [3, 5], width: 0.4, mask: pen.crescent(cx, cy, r + 1, -r * 0.4, -r * 0.4, 1.02) });
  pen.el('circle', { cx, cy, r, fill: 'none', stroke: pen.ink, 'stroke-width': 1 }, g);
  pen.el('circle', { cx, cy, r: r * 0.7, fill: 'none', stroke: pen.ink, 'stroke-width': 0.45 }, g);
  pen.el('circle', { cx, cy, r: 1.6, fill: pen.ink }, g);
}

/**
 * A block and tackle (taglia) hung at (x, y): an upper block of three sheaves, a lower one
 * `drop` below it, the falls between; the hauling part leaves the upper block's right side
 * and is returned. The lower block's hook is at the returned `hook`.
 */
export function tackle(pen: Pen, x: number, y: number, drop: number): { haul: P; hook: P } {
  const g = pen.g();
  const block = (top: number, flip: boolean) => {
    const w = 34;
    const h = 64;
    const shell = `M${x - w / 2} ${top + 8}Q${x - w / 2} ${top} ${x} ${top}Q${x + w / 2} ${top} ${x + w / 2} ${top + 8}V${top + h - 8}Q${x + w / 2} ${top + h} ${x} ${top + h}Q${x - w / 2} ${top + h} ${x - w / 2} ${top + h - 8}Z`;
    shade(pen, g, `M${x + 4} ${top}H${x + w / 2}V${top + h}H${x + 4}Z`, { x: x, y: top, w: w / 2 + 2, h }, { gap: 1.6, angle: 75, len: [3, 6], width: 0.4 });
    stroke(pen, g, shell, 1.1);
    for (let i = 0; i < 3; i++) sheave(pen, g, x, top + 13 + i * 19, 7.5);
    // Its strap and hook (up for the upper block, down for the lower).
    if (!flip) stroke(pen, g, `M${x} ${top}V${top - 16} M${x - 2} ${top - 16}C${x - 2} ${top - 26} ${x + 8} ${top - 26} ${x + 8} ${top - 18}`, 1.1);
    else stroke(pen, g, `M${x} ${top + h}V${top + h + 12} M${x - 1.5} ${top + h + 12}C${x - 1.5} ${top + h + 22} ${x + 9} ${top + h + 22} ${x + 9} ${top + h + 14}C${x + 9} ${top + h + 9} ${x + 4} ${top + h + 8} ${x + 2} ${top + h + 10}`, 1.2);
    return { top, h };
  };
  const up = block(y, false);
  const low = block(y + up.h + drop, true);
  // The falls: six parts of rope between the blocks, each with its twist.
  let falls = '';
  for (const dx of [-14, -9, -4, 4, 9, 14]) {
    falls += `M${x + dx} ${y + up.h - 4}V${low.top + 4}`;
    for (let yy = y + up.h + 4; yy < low.top; yy += 7) falls += `M${x + dx - 1.2} ${yy}l2.4 2`;
  }
  stroke(pen, g, falls, 0.55);
  const haul: P = [x + 17, y + 13];
  return { haul, hook: [x + 4, low.top + low.h + 20] };
}

/**
 * A framed picture hung from a hook by two cords: a moulded frame, a small landscape sketched
 * inside it (hills, a tower), the frame's thickness hatched on its right and lower side.
 */
export function framedPicture(pen: Pen, hook: P, w: number, h: number, rot = 0) {
  const top = hook[1] + 46;
  const x = hook[0] - w / 2;
  const g = pen.g({ transform: `rotate(${rot},${hook[0]},${hook[1]})` });
  stroke(pen, g, `M${f(hook)}L${x + 14} ${top + 4} M${f(hook)}L${x + w - 14} ${top + 4}`, 0.7);
  const outer: P[] = [[x, top], [x + w, top], [x + w, top + h], [x, top + h]];
  const depth: P[] = [[x + w, top], [x + w + 7, top + 6], [x + w + 7, top + h + 6], [x + 7, top + h + 6], [x, top + h], [x + w, top + h]];
  shade(pen, g, poly(depth), boxOf(depth), { gap: 1.5, angle: 70, len: [3, 6], width: 0.45 });
  stroke(pen, g, `${poly(outer)}${poly(depth)}`, 1.1);
  const m = 10;
  stroke(pen, g, `M${x + m} ${top + m}h${w - 2 * m}v${h - 2 * m}h${-(w - 2 * m)}z M${x} ${top}l${m} ${m} M${x + w} ${top}l${-m} ${m} M${x} ${top + h}l${m} ${-m} M${x + w} ${top + h}l${-m} ${-m}`, 0.6);
  // The moulding's beads along the top.
  for (let bx = x + 16; bx < x + w - 10; bx += 9) pen.el('circle', { cx: bx, cy: top + 5, r: 1.1, fill: 'none', stroke: pen.ink, 'stroke-width': 0.45 }, g);
  // The picture: a horizon, hills, a tower on the far one, a tree, birds.
  const ix = x + m + 4;
  const iy = top + m + 4;
  const iw = w - 2 * m - 8;
  const ih = h - 2 * m - 8;
  const land = pen.g({ opacity: 0.85 }, g);
  stroke(pen, land, `M${ix} ${iy + ih * 0.62}Q${ix + iw * 0.25} ${iy + ih * 0.38} ${ix + iw * 0.5} ${iy + ih * 0.58}T${ix + iw} ${iy + ih * 0.5}`, 0.7);
  stroke(pen, land, `M${ix} ${iy + ih * 0.82}Q${ix + iw * 0.4} ${iy + ih * 0.66} ${ix + iw} ${iy + ih * 0.86}`, 0.6);
  const tx = ix + iw * 0.7;
  const ty = iy + ih * 0.52;
  stroke(pen, land, `M${tx} ${ty}v-22h8v22 M${tx - 1} ${ty - 22}h10 M${tx} ${ty - 26}h2v4 M${tx + 3} ${ty - 26}h2v4 M${tx + 6} ${ty - 26}h2v4`, 0.6);
  stroke(pen, land, `M${ix + iw * 0.18} ${iy + ih * 0.66}v-16 M${ix + iw * 0.18 - 9} ${iy + ih * 0.52}q9 -16 18 0q-9 6 -18 0`, 0.6);
  stroke(pen, land, `M${ix + iw * 0.4} ${iy + ih * 0.2}q3 -3 6 0q3 -3 6 0 M${ix + iw * 0.52} ${iy + ih * 0.14}q2 -2 4 0q2 -2 4 0`, 0.5);
  shade(pen, land, `M${ix} ${iy + ih * 0.82}Q${ix + iw * 0.4} ${iy + ih * 0.66} ${ix + iw} ${iy + ih * 0.86}V${iy + ih}H${ix}Z`, { x: ix, y: iy + ih * 0.6, w: iw, h: ih * 0.4 }, { gap: 2.2, angle: 20, len: [4, 8], width: 0.4, opacity: 0.7 });
  return { x, y: top, w, h };
}

/**
 * An A-frame (capra) standing on `base` at cx, `h` tall, with a windlass between its legs,
 * the crank on the near side and a gear pair driving the drum. Returns the head sheave's top
 * and where the rope comes onto the drum.
 */
export function capra(pen: Pen, cx: number, base: number, h: number): { head: P; drum: P } {
  const g = pen.g();
  let drumTop: P = [cx, base];
  const top: P = [cx, base - h];
  const spread = h * 0.36;
  const legs = [[cx - spread, base], [cx + spread, base]] as P[];
  for (const [i, foot] of legs.entries()) {
    const u: P = [foot[0] - top[0], foot[1] - top[1]];
    const L = Math.hypot(u[0], u[1]);
    const n: P = [-u[1] / L * 7, u[0] / L * 7];
    const leg: P[] = [add(top, n, -1), add(top, n, 1), add(foot, n, 1), add(foot, n, -1)];
    if (i === 1) shade(pen, g, poly(leg), boxOf(leg), { gap: 1.8, angle: 80, len: [4, 8], width: 0.45 });
    stroke(pen, g, poly(leg), 1.1);
    // Its foot sits in a shoe on the ground.
    stroke(pen, g, `M${foot[0] - 14} ${base}h28v8h-28z`, 0.8);
  }
  const at = (t: number, s: -1 | 1): P => [cx + s * spread * t, base - h + h * t];
  // Crossbars, pegged.
  for (const t of [0.42, 0.78]) {
    const a = at(t, -1);
    const b = at(t, 1);
    stroke(pen, g, `M${f(a)}L${f(b)}M${a[0]} ${a[1] + 8}L${b[0]} ${b[1] + 8}`, 0.9);
    for (const p of [a, b]) pen.el('circle', { cx: p[0], cy: p[1] + 4, r: 2, fill: pen.ink }, g);
  }
  // The head: a sheave the hauling part runs over.
  sheave(pen, g, top[0], top[1] - 2, 10);
  // The windlass drum between the legs, low where they stand wide, rope wound on it.
  const t = 0.62;
  const dy = base - h + h * t;
  const dw = 2 * spread * t * 0.78;
  const drum: P[] = [[cx - dw / 2, dy - 14], [cx + dw / 2, dy - 14], [cx + dw / 2, dy + 14], [cx - dw / 2, dy + 14]];
  shade(pen, g, poly([[cx - dw / 2, dy + 2], [cx + dw / 2, dy + 2], [cx + dw / 2, dy + 14], [cx - dw / 2, dy + 14]]), boxOf(drum), { gap: 1.5, angle: 85, len: [3, 6], width: 0.4 });
  stroke(pen, g, poly(drum), 1);
  let wound = '';
  for (let x = cx - dw / 2 + 4; x < cx + dw / 2 - 2; x += 4) wound += `M${x} ${dy - 14}l3 28`;
  stroke(pen, g, wound, 0.4);
  // Its axle runs out through the left leg to a wheel, driven by a pinion on the crank.
  const wheel: P = [cx - spread * t - 44, dy];
  stroke(pen, g, `M${cx - dw / 2} ${dy - 2}H${wheel[0]} M${cx - dw / 2} ${dy + 2}H${wheel[0]}`, 0.7);
  pen.gear(wheel[0], wheel[1], 24, 2.6, 0.1, 5);
  const pinion: P = [wheel[0] + (2.6 * (24 + 10)) / 2 * Math.cos(-2.44), wheel[1] + (2.6 * (24 + 10)) / 2 * Math.sin(-2.44)];
  pen.gear(pinion[0], pinion[1], 10, 2.6, 0.3, 3);
  stroke(pen, g, `M${f(pinion)}l-26 -20l-4 20 M${pinion[0] - 30} ${pinion[1]}h-8`, 1.2);
  pen.label(wheel[0] - 4, wheel[1] + 48, 'r', 14);
  drumTop = [cx - dw / 2 + 8, dy - 14];
  return { head: [top[0], top[1] - 12], drum: drumTop };
}

/** A plumb line from (x, y), `len` long, ending in a turned lead bob. */
export function plumb(pen: Pen, x: number, y: number, len: number) {
  const g = pen.g();
  stroke(pen, g, `M${x} ${y}V${y + len}`, 0.6);
  const b = y + len;
  const bob = `M${x - 3} ${b}H${x + 3}L${x + 9} ${b + 14}Q${x + 8} ${b + 26} ${x} ${b + 34}Q${x - 8} ${b + 26} ${x - 9} ${b + 14}Z`;
  shade(pen, g, bob, { x: x - 9, y: b, w: 18, h: 34 }, { gap: 1.4, angle: 75, len: [3, 6], width: 0.4, mask: pen.crescent(x, b + 16, 20, -7, -6, 1.02) });
  stroke(pen, g, bob, 1);
  stroke(pen, g, `M${x - 8} ${b + 14}h16`, 0.45);
  dashed(pen, pen.g({ class: 'c0', opacity: 0.5 }), `M${x} ${b + 36}V${b + 70}`, 0.45, '6 3 1 3');
  text(pen, g, x + 14, b + 22, NOTES.plumb, 11, 0.6);
}

/**
 * The picture's flight as a motion study: a dotted arc from `a` over `c` down to `b`, the
 * picture drawn small at five moments along it, turning as it falls, each numbered; the
 * angle of the throw measured at the start.
 */
export function flight(pen: Pen, a: P, c: P, b: P) {
  const at = (t: number): P => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
  const c0 = pen.g({ class: 'c0', opacity: 0.6 });
  dashed(pen, c0, `M${f(a)}Q${f(c)} ${f(b)}`, 0.6, '1 5');
  // Time ticks across the arc.
  let ticks = '';
  for (let i = 1; i < 12; i++) {
    const t = i / 12;
    const p = at(t);
    const q = at(t + 0.01);
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n: P = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L];
    ticks += `M${f(add(p, n, -4))}L${f(add(p, n, 4))}`;
  }
  stroke(pen, pen.g({ opacity: 0.7 }), ticks, 0.5);
  const roman = ['i', 'ii', 'iii', 'iv', 'v'];
  roman.forEach((r, i) => {
    const t = 0.12 + i * 0.19;
    const p = at(t);
    const k = 1 - i * 0.09;
    const g = frame(pen, p[0], p[1], k, -8 + i * 17);
    const w = 44;
    const h = 32;
    const opacity = 0.95 - i * 0.12;
    const fg = pen.g({ opacity }, g);
    if (i % 2 === 0) shade(pen, fg, `M${w / 2 - 6} ${-h / 2}H${w / 2}V${h / 2}H${-w / 2}V${h / 2 - 6}H${w / 2 - 6}Z`, { x: -w / 2, y: -h / 2, w, h }, { gap: 1.4, angle: 70, len: [3, 5], width: 0.4 });
    stroke(pen, fg, `M${-w / 2} ${-h / 2}h${w}v${h}h${-w}z M${-w / 2 + 5} ${-h / 2 + 5}h${w - 10}v${h - 10}h${-(w - 10)}z`, 0.8);
    stroke(pen, fg, `M${-w / 2 + 6} ${4}q8 -8 16 -2t16 -2`, 0.45);
    text(pen, g, -4, -h / 2 - 8, r, 11, 0.8, 8 - i * 17);
  });
  // The throw's angle at the start, against the level.
  const s1 = at(0.04);
  const ang = Math.atan2(s1[1] - a[1], s1[0] - a[0]);
  const R = 46;
  dashed(pen, c0, `M${a[0]} ${a[1]}H${a[0] - 80}`, 0.5, '6 3 1 3');
  stroke(pen, pen.g(), `M${a[0] - R} ${a[1]}A${R} ${R} 0 0 1 ${f([a[0] + Math.cos(ang) * R, a[1] + Math.sin(ang) * R])}`, 0.6);
  text(pen, pen.g(), a[0] - 80, a[1] + 18, NOTES.angle, 11, 0.7);
  pen.el('circle', { cx: a[0], cy: a[1], r: 2.4, fill: pen.ink });
  // Where it lands: a small cross in a circle.
  pen.el('circle', { cx: b[0], cy: b[1], r: 7, fill: 'none', stroke: pen.ink, 'stroke-width': 0.7 });
  stroke(pen, pen.g(), `M${b[0] - 11} ${b[1]}h22M${b[0]} ${b[1] - 11}v22`, 0.5);
}

/** A tallow candle in a dish, its flame and the light it throws drawn as rays. */
export function candle(pen: Pen, cx: number, base: number, h = 70) {
  const g = pen.g();
  const w = h * 0.2;
  // The dish and its ring handle.
  stroke(pen, g, `M${cx - w * 2.4} ${base}Q${cx} ${base + 12} ${cx + w * 2.4} ${base}L${cx + w * 2.1} ${base - 6}H${cx - w * 2.1}Z M${cx + w * 2.4} ${base - 3}c12 -2 14 12 2 10`, 1);
  const body: P[] = [[cx - w / 2, base - 6], [cx - w / 2, base - h], [cx + w / 2, base - h], [cx + w / 2, base - 6]];
  shade(pen, g, poly([[cx + 1, base - h], [cx + w / 2, base - h], [cx + w / 2, base - 6], [cx + 1, base - 6]]), boxOf(body), { gap: 1.5, angle: 85, len: [4, 8], width: 0.4 });
  stroke(pen, g, poly(body, false), 1);
  // A drip down its side, the wick, the flame in two lines.
  stroke(pen, g, `M${cx - w / 2} ${base - h + 4}q-3 10 0 18q2 4 -1 10 M${cx - w / 2} ${base - h}Q${cx} ${base - h + 4} ${cx + w / 2} ${base - h}`, 0.7);
  stroke(pen, g, `M${cx} ${base - h}v-7`, 0.9);
  const fy = base - h - 7;
  stroke(pen, g, `M${cx} ${fy}C${cx - 8} ${fy - 8} ${cx - 3} ${fy - 20} ${cx} ${fy - 28}C${cx + 3} ${fy - 20} ${cx + 8} ${fy - 8} ${cx} ${fy}Z`, 0.9);
  stroke(pen, g, `M${cx} ${fy - 2}C${cx - 3} ${fy - 8} ${cx - 1} ${fy - 14} ${cx} ${fy - 17}`, 0.5);
  const rays = pen.g({ class: 'c0', opacity: 0.5 });
  let d = '';
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI * 0.95 + (i / 10) * Math.PI * 0.9;
    d += `M${f([cx + Math.cos(a) * 22, fy - 12 + Math.sin(a) * 22])}L${f([cx + Math.cos(a) * (34 + (i % 2) * 12), fy - 12 + Math.sin(a) * (34 + (i % 2) * 12)])}`;
  }
  dashed(pen, rays, d, 0.45, '2 3');
  text(pen, g, cx - 40, base + 24, NOTES.candle, 11, 0.6);
}

/** A pair of rivet spectacles, folded, seen from above: two rims, the rivet, lenses hatched lightly. */
export function spectacles(pen: Pen, cx: number, cy: number, r = 16) {
  const g = pen.g();
  for (const sx of [-1, 1]) {
    const x = cx + sx * (r + 6);
    shade(pen, g, circle(x, cy, r - 2), { x: x - r, y: cy - r, w: 2 * r, h: 2 * r }, { gap: 2.4, angle: 35, len: [3, 6], width: 0.35, opacity: 0.6, mask: pen.crescent(x, cy, r, r * 0.4, r * 0.4, 0.9) });
    pen.el('circle', { cx: x, cy, r, fill: 'none', stroke: pen.ink, 'stroke-width': 1.6 }, g);
    pen.el('circle', { cx: x, cy, r: r - 3, fill: 'none', stroke: pen.ink, 'stroke-width': 0.5 }, g);
    // The glint, on the side toward the light.
    stroke(pen, g, `M${x - r * 0.55} ${cy - r * 0.2}q2 -6 8 -8`, 0.6);
  }
  // The two handles riveted together over the nose.
  stroke(pen, g, `M${cx - 6} ${cy - r + 2}Q${cx} ${cy - r - 14} ${cx + 6} ${cy - r + 2}`, 1.2);
  pen.el('circle', { cx, cy: cy - r - 6, r: 2.4, fill: 'none', stroke: pen.ink, 'stroke-width': 0.9 }, g);
  text(pen, g, cx - r * 2.4, cy + r + 20, NOTES.spectacles, 11, 0.6);
}

/** An open book, seen from above at a slant: two pages of lines, the spine's shadow, a ribbon. */
export function openBook(pen: Pen, x: number, y: number, w = 150, rot = -4) {
  const g = pen.g({ transform: `rotate(${rot},${x + w / 2},${y})` });
  const h = w * 0.42;
  const half = w / 2;
  const L = `M${x + half} ${y + 4}Q${x + half * 0.5} ${y - 6} ${x} ${y}V${y + h}Q${x + half * 0.5} ${y + h - 6} ${x + half} ${y + h + 4}Z`;
  const R = `M${x + half} ${y + 4}Q${x + half * 1.5} ${y - 6} ${x + w} ${y}V${y + h}Q${x + half * 1.5} ${y + h - 6} ${x + half} ${y + h + 4}Z`;
  // The board under the pages, and the stacked page edges.
  stroke(pen, g, `M${x - 4} ${y + 2}V${y + h + 4}Q${x + half * 0.5} ${y + h} ${x + half} ${y + h + 9}Q${x + half * 1.5} ${y + h} ${x + w + 4} ${y + h + 4}V${y + 2}`, 0.9);
  stroke(pen, g, `M${x - 2} ${y + h + 2}Q${x + half * 0.5} ${y + h - 2} ${x + half} ${y + h + 6.5}Q${x + half * 1.5} ${y + h - 2} ${x + w + 2} ${y + h + 2}`, 0.4);
  shade(pen, g, `M${x + half - 14} ${y}H${x + half}V${y + h + 6}H${x + half - 14}Z`, { x: x + half - 14, y: y - 4, w: 16, h: h + 12 }, { gap: 1.4, angle: 80, len: [3, 6], width: 0.4 });
  stroke(pen, g, `${L}${R}`, 1);
  // Lines of writing on both pages; a drawing on the right one.
  let lines = '';
  for (let i = 0; i < 7; i++) {
    const yy = y + 8 + i * (h - 14) / 6;
    lines += `M${x + 8} ${yy.toFixed(1)}Q${x + half * 0.5} ${(yy - 4).toFixed(1)} ${x + half - 10} ${(yy + 2).toFixed(1)}`;
    if (i > 3) lines += `M${x + half + 10} ${(yy + 2).toFixed(1)}Q${x + half * 1.5} ${(yy - 4).toFixed(1)} ${x + w - 8} ${yy.toFixed(1)}`;
  }
  stroke(pen, g, lines, 0.4, { opacity: 0.75 });
  pen.el('circle', { cx: x + half * 1.5, cy: y + h * 0.3, r: h * 0.18, fill: 'none', stroke: pen.ink, 'stroke-width': 0.6 }, g);
  stroke(pen, g, `M${x + half * 1.5 - h * 0.28} ${y + h * 0.3}h${h * 0.56} M${x + half * 1.5} ${y + h * 0.3 - h * 0.26}v${h * 0.52}`, 0.35);
  // The ribbon marker, hanging out below.
  stroke(pen, g, `M${x + half + 3} ${y + h + 6}q4 16 -2 30l4 -3l3 4q4 -14 -1 -31`, 0.8);
  text(pen, g, x + w + 12, y + h * 0.6, NOTES.book, 11, 0.6);
}

/** A ratchet wheel with its pawl and spring: it turns one way only. */
export function ratchet(pen: Pen, cx: number, cy: number, r = 26) {
  const g = pen.g();
  const n = 14;
  let d = '';
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    const p0: P = [cx + Math.cos(a0) * r * 0.78, cy + Math.sin(a0) * r * 0.78];
    const p1: P = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r];
    const p2: P = [cx + Math.cos(a1) * r * 0.78, cy + Math.sin(a1) * r * 0.78];
    d += `${i ? 'L' : 'M'}${f(p0)}L${f(p1)}L${f(p2)}`;
  }
  d += 'Z';
  shade(pen, g, d, { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r }, { gap: 1.6, len: [3, 6], width: 0.4, mask: pen.crescent(cx, cy, r + 1, -r * 0.4, -r * 0.4, 1.02) });
  stroke(pen, g, d, 1);
  pen.el('circle', { cx, cy, r: r * 0.3, fill: 'none', stroke: pen.ink, 'stroke-width': 0.8 }, g);
  pen.el('circle', { cx, cy, r: 2, fill: pen.ink }, g);
  // The pawl on its pin, resting in a tooth; the spring that holds it there.
  const pin: P = [cx + r * 1.5, cy - r * 1.05];
  const tip: P = [cx + Math.cos(-0.55) * r * 0.86, cy + Math.sin(-0.55) * r * 0.86];
  stroke(pen, g, `M${f(pin)}L${f(tip)}L${f(add(pin, [-2, 6]))}Z`, 1);
  pen.el('circle', { cx: pin[0], cy: pin[1], r: 2.6, fill: 'none', stroke: pen.ink, 'stroke-width': 0.9 }, g);
  let spring = `M${pin[0] + 4} ${pin[1] - 2}`;
  for (let i = 0; i < 6; i++) spring += `l4 ${i % 2 ? 5 : -5}`;
  stroke(pen, g, spring, 0.6);
  dashed(pen, pen.g({ class: 'c0', opacity: 0.5 }), `M${cx - r * 1.2} ${cy}A${r * 1.2} ${r * 1.2} 0 0 1 ${cx} ${cy - r * 1.2}`, 0.5);
  stroke(pen, g, `M${cx - 3} ${cy - r * 1.2 - 3}l6 3l-6 3`, 0.6);
  text(pen, g, cx - r, cy + r + 20, NOTES.ratchet, 11, 0.6);
}

/** A pendulum hung from a bracket at (x, y), swung out `swing` radians, its arc measured. */
export function pendulum(pen: Pen, x: number, y: number, len: number, swing = 0.22) {
  const g = pen.g();
  stroke(pen, g, `M${x - 16} ${y}h32 M${x - 12} ${y}v-6h24v6`, 1);
  shade(pen, g, `M${x - 12} ${y - 6}h24v6h-24z`, { x: x - 12, y: y - 6, w: 24, h: 6 }, { gap: 1.4, angle: 45, len: [3, 5], width: 0.4 });
  const c0 = pen.g({ class: 'c0', opacity: 0.55 });
  dashed(pen, c0, `M${x} ${y}V${y + len + 30}`, 0.45, '6 3 1 3');
  for (const s of [-1, 1]) {
    const b: P = [x + Math.sin(s * swing) * len, y + Math.cos(swing) * len];
    dashed(pen, c0, `M${x} ${y}L${f(b)}`, 0.45, '2 3');
  }
  dashed(pen, c0, `M${f([x + Math.sin(-swing) * len, y + Math.cos(swing) * len])}A${len} ${len} 0 0 0 ${f([x + Math.sin(swing) * len, y + Math.cos(swing) * len])}`, 0.5, '1 4');
  // The pendulum itself, at the right of its swing.
  const a = swing * 0.8;
  const bob: P = [x + Math.sin(a) * len, y + Math.cos(a) * len];
  stroke(pen, g, `M${x} ${y}L${f(bob)}`, 0.9);
  shade(pen, g, circle(bob[0], bob[1], 11), { x: bob[0] - 11, y: bob[1] - 11, w: 22, h: 22 }, { gap: 1.4, len: [3, 5], width: 0.4, mask: pen.crescent(bob[0], bob[1], 12, -4, -4, 1.02) });
  pen.el('circle', { cx: bob[0], cy: bob[1], r: 11, fill: 'none', stroke: pen.ink, 'stroke-width': 1.1 }, g);
  pen.el('circle', { cx: bob[0], cy: bob[1], r: 4, fill: 'none', stroke: pen.ink, 'stroke-width': 0.5 }, g);
  text(pen, g, x - 40, y + len + 46, NOTES.pendulum, 11, 0.6);
}

/** A warded key, seen flat: bow, shank and bit, with its wards cut. */
export function key(pen: Pen, x: number, y: number, len = 90, rot = -20) {
  const g = frame(pen, x, y, len / 90, rot);
  const bow = 'M0 0m-16 0a16 12 0 1 0 32 0a16 12 0 1 0 -32 0Z';
  shade(pen, g, bow, { x: -16, y: -12, w: 32, h: 24 }, { gap: 1.5, len: [3, 5], width: 0.4, mask: pen.crescent(0, 0, 18, -6, -5, 1.02) });
  stroke(pen, g, `${bow}M-8 0a8 5 0 1 0 16 0a8 5 0 1 0 -16 0Z`, 1);
  stroke(pen, g, 'M16 -3H84 M16 3H84 M24 -5v10 M28 -5v10', 0.9);
  const bit: P[] = [[64, 3], [64, 18], [70, 18], [70, 12], [74, 12], [74, 18], [84, 18], [84, 3]];
  shade(pen, g, poly(bit), boxOf(bit), { gap: 1.4, angle: 70, len: [3, 5], width: 0.4 });
  stroke(pen, g, poly(bit), 0.9);
  text(pen, g, -10, 34, NOTES.keyStudy, 11, 0.6, -rot);
}
