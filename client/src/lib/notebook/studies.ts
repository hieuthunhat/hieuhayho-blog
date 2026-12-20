import type { Pen } from './draw';
import { NOTES } from './italian';

/*
 * Studies of a programmer's things drawn as a Renaissance notebook would (owner review rv2.0,
 * items 3, 6, 7: "Renaissance mixed with modern IT"): a laptop as a calculating machine, a
 * binary tree as a botanical plate, the pointer in a proportion study, a mouse as anatomy, a
 * server network as an astrolabe, a timeout as an hourglass, a shopping cart as a goods cart,
 * a circuit as a fortress plan, the stack as a tower of floors, a database as a cistern.
 * All original shapes, built with the same pen (draw.ts): construction first, then outlines,
 * hatching on the side away from the light (upper left), a sanguine wash, Italian notes.
 */

export type P = [number, number];
type Box = { x: number; y: number; w: number; h: number };

export const f = (p: P) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
export const poly = (pts: P[], close = true) => `M${pts.map(f).join('L')}${close ? 'Z' : ''}`;
export const add = (a: P, b: P, k = 1): P => [a[0] + b[0] * k, a[1] + b[1] * k];
const FELL = 'IM Fell English';

export function boxOf(pts: P[], pad = 2): Box {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return { x, y, w: Math.max(...xs) - x + pad, h: Math.max(...ys) - y + pad };
}

/** Hatching inside a closed path `d`, over `box`. */
export function shade(pen: Pen, parent: Element, d: string, box: Box, opts: Partial<Parameters<Pen['hatch']>[1]> = {}) {
  const clip = pen.clip((c) => pen.el('path', { d }, c));
  return pen.hatch(parent, { ...box, gap: 2.6, ...opts, clip });
}

/** A local frame: (x, y) is its origin, `k` its scale. */
export const frame = (pen: Pen, x: number, y: number, k = 1, rot = 0) =>
  pen.g({ transform: `translate(${x},${y}) rotate(${rot}) scale(${k})` });

export function stroke(pen: Pen, parent: Element, d: string, width = 1, extra: Record<string, string | number> = {}) {
  return pen.el('path', { d, fill: 'none', stroke: pen.ink, 'stroke-width': width, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...extra }, parent);
}

export function dashed(pen: Pen, parent: Element, d: string, width = 0.5, dash = '2 4') {
  return stroke(pen, parent, d, width, { 'stroke-dasharray': dash });
}

/** Italic text in a local frame (labels and notes inside a scaled study). */
export function text(pen: Pen, parent: Element, x: number, y: number, s: string, size = 13, opacity = 0.6, rot = 0) {
  pen.el('text', { x, y, 'font-family': FELL, 'font-style': 'italic', 'font-size': size, fill: pen.ink, 'fill-opacity': opacity, transform: rot ? `rotate(${rot},${x},${y})` : null }, parent).textContent = s;
}

export const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

/**
 * A laptop seen from the front left, opened: "a calculating machine, screen and keyboard".
 * Origin at the deck's front left corner; about 350 × 300 at k = 1, rising above the origin.
 */
export function laptop(pen: Pen, x: number, y: number, k = 1) {
  const g = frame(pen, x, y, k);
  const A: P = [0, 0];
  const B: P = [250, 34];
  const d: P = [96, -52];
  const th: P = [0, 11];
  const s: P = [-16, -180];
  const C = add(B, d);
  const D = add(A, d);
  const deck = (u: number, v: number): P => [A[0] + u * (B[0] - A[0]) + v * d[0], A[1] + u * (B[1] - A[1]) + v * d[1]];
  const scr = (u: number, v: number): P => [D[0] + u * (C[0] - D[0]) + v * s[0], D[1] + u * (C[1] - D[1]) + v * s[1]];
  const quad = (fn: (u: number, v: number) => P, u0: number, u1: number, v0: number, v1: number) => [fn(u0, v0), fn(u1, v0), fn(u1, v1), fn(u0, v1)];

  // Construction: the hinge axis carried out, the screen's rake, a compass at the hinge.
  const c0 = pen.g({ class: 'c0', opacity: 0.55 }, g);
  dashed(pen, c0, `M${f(add(D, [D[0] - C[0], D[1] - C[1]], 0.35))}L${f(add(C, [C[0] - D[0], C[1] - D[1]], 0.4))}`, 0.45, '6 3 1 3');
  dashed(pen, c0, `M${f(D)}L${f(add(D, s, 1.18))} M${f(C)}L${f(add(C, d, 0.9))}`, 0.45);
  pen.el('circle', { cx: C[0], cy: C[1], r: 46, fill: 'none', stroke: pen.ink, 'stroke-width': 0.45, 'stroke-dasharray': '2 4' }, c0);
  stroke(pen, c0, `M${f(add(C, [0.88, -0.48], 46))}A46 46 0 0 0 ${f(add(C, [-0.09, -1], 46))}`, 0.6);

  // Ground shadow, then the deck's two visible edges in shade.
  const ground = [add(A, th), add(B, th), add(add(C, th), [46, 10]), add(add(B, th), [40, 18])];
  shade(pen, g, poly(ground), boxOf(ground), { gap: 3.2, width: 0.45, opacity: 0.6 });
  const front = [A, B, add(B, th), add(A, th)];
  const side = [B, C, add(C, th), add(B, th)];
  shade(pen, g, poly(front), boxOf(front), { gap: 1.8, angle: 70, len: [5, 9] });
  shade(pen, g, poly(side), boxOf(side), { gap: 2.4, angle: -20, len: [5, 9], width: 0.5 });
  stroke(pen, g, poly([A, B, C, D]), 1.2);
  stroke(pen, g, poly(front), 0.9);
  stroke(pen, g, poly(side), 0.9);

  // Keys: four rows of eleven, one path; the touchpad below them.
  let keys = '';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 11; c++) {
      const u0 = 0.07 + c * 0.078;
      const v0 = 0.44 + r * 0.125;
      keys += poly(quad(deck, u0 + 0.008, u0 + 0.07, v0 + 0.02, v0 + 0.105));
    }
  }
  stroke(pen, g, keys, 0.5);
  stroke(pen, g, poly(quad(deck, 0.38, 0.62, 0.07, 0.33)), 0.7);

  // The screen: lid, bezel, glass with a sheen, and lines of code in it.
  const lid = quad(scr, 0, 1, 0, 1);
  const glass = quad(scr, 0.05, 0.95, 0.07, 0.93);
  stroke(pen, g, poly(lid), 1.2);
  stroke(pen, g, poly(glass), 0.7);
  shade(pen, g, poly(glass), boxOf(glass), { gap: 4.2, angle: 60, len: [10, 22], width: 0.4, opacity: 0.35 });
  const indent = [0, 1, 1, 2, 2, 1, 2, 1, 0];
  let code = '';
  indent.forEach((n, i) => {
    const v = 0.84 - i * 0.075;
    const u = 0.12 + n * 0.06;
    code += `M${f(scr(u, v))}L${f(scr(u + 0.18 + pen.rnd() * 0.42, v))}`;
  });
  stroke(pen, g, code, 0.9);
  // The hinge: a barrel along the back edge.
  stroke(pen, g, `M${f(add(D, [6, 3]))}L${f(add(C, [-6, 3]))}`, 2.4);
  text(pen, g, ...add(scr(0.08, 0.94), [-2, -8]), '{ }', 15, 0.85);
  text(pen, g, ...add(scr(0.5, 0), [-4, 22]), 'a', 16, 1);
  text(pen, g, ...add(C, [52, -20]), 'α', 15, 1);
  text(pen, g, -8, 52, NOTES.laptop, 13);
  return g;
}

/**
 * A binary tree as a botanical plate: roots in the ground, each branch splitting in two,
 * leaves at the ends, the branch bits 0 and 1 written along the first forks.
 * Root at (x, y); about 360 tall at k = 1.
 */
export function binaryTree(pen: Pen, x: number, y: number, k = 1, lean = 0) {
  const g = frame(pen, x, y, k);
  // Ground, soil hatched below it, a few roots.
  stroke(pen, g, 'M-130 0H150', 0.9);
  const soil: P[] = [[-130, 0], [150, 0], [150, 16], [-130, 16]];
  shade(pen, g, poly(soil), boxOf(soil), { gap: 3, len: [5, 10], width: 0.45, opacity: 0.7 });
  for (const [ex, ey] of [[-58, 30], [-24, 44], [16, 40], [52, 26]] as P[]) {
    stroke(pen, g, `M0 0Q${ex * 0.4} ${ey * 0.8} ${ex} ${ey}`, 0.8);
  }
  const branch = (p: P, a: number, len: number, w: number, depth: number) => {
    const end: P = [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len];
    const bend = pen.jr(len * 0.1);
    const mid: P = [(p[0] + end[0]) / 2 - Math.sin(a) * bend, (p[1] + end[1]) / 2 + Math.cos(a) * bend];
    const nx = -Math.sin(a);
    const ny = Math.cos(a);
    if (w > 3) {
      // A thick limb: two edges, tapering, hatched on its right.
      const w1 = w * 0.62;
      const L: P[] = [[p[0] - nx * w / 2, p[1] - ny * w / 2], [mid[0] - nx * (w + w1) / 4, mid[1] - ny * (w + w1) / 4], [end[0] - nx * w1 / 2, end[1] - ny * w1 / 2]];
      const R: P[] = [[p[0] + nx * w / 2, p[1] + ny * w / 2], [mid[0] + nx * (w + w1) / 4, mid[1] + ny * (w + w1) / 4], [end[0] + nx * w1 / 2, end[1] + ny * w1 / 2]];
      const outline = `M${f(L[0])}Q${f(L[1])} ${f(L[2])}L${f(R[2])}Q${f(R[1])} ${f(R[0])}Z`;
      shade(pen, g, outline, boxOf([...L, ...R]), { gap: 1.9, angle: 80, len: [4, 8], width: 0.45 });
      stroke(pen, g, `M${f(L[0])}Q${f(L[1])} ${f(L[2])} M${f(R[0])}Q${f(R[1])} ${f(R[2])}`, 1);
    } else {
      stroke(pen, g, `M${f(p)}Q${f(mid)} ${f(end)}`, Math.max(0.7, w * 0.5));
    }
    if (depth === 0) {
      // A leaf: almond-shaped, with its midrib.
      const lx = Math.cos(a);
      const ly = Math.sin(a);
      const tip: P = [end[0] + lx * 26, end[1] + ly * 26];
      const c1: P = [end[0] + lx * 13 + nx * 9, end[1] + ly * 13 + ny * 9];
      const c2: P = [end[0] + lx * 13 - nx * 9, end[1] + ly * 13 - ny * 9];
      const leaf = `M${f(end)}Q${f(c1)} ${f(tip)}Q${f(c2)} ${f(end)}Z`;
      if (pen.rnd() < 0.5) shade(pen, g, leaf, boxOf([end, tip, c1, c2]), { gap: 1.8, angle: 30, len: [3, 6], width: 0.4 });
      stroke(pen, g, leaf, 0.8);
      stroke(pen, g, `M${f(end)}L${f(tip)}`, 0.45);
      return;
    }
    pen.el('circle', { cx: end[0], cy: end[1], r: 3.4, fill: 'none', stroke: pen.ink, 'stroke-width': 0.8 }, g);
    const spread = 0.46 + pen.jr(0.06);
    const next = len * (0.72 + pen.jr(0.04));
    if (depth >= 3) {
      text(pen, g, end[0] + Math.cos(a - spread) * next * 0.5 - 12, end[1] + Math.sin(a - spread) * next * 0.5, '0', 11, 0.8);
      text(pen, g, end[0] + Math.cos(a + spread) * next * 0.5 + 5, end[1] + Math.sin(a + spread) * next * 0.5, '1', 11, 0.8);
    }
    branch(end, a - spread, next, w * 0.6, depth - 1);
    branch(end, a + spread, next, w * 0.6, depth - 1);
  };
  branch([0, 0], -Math.PI / 2 + lean, 110, 12, 4);
  text(pen, g, 14, -40, 'radice', 11, 0.7);
  text(pen, g, -120, 40, NOTES.tree, 13);
  return g;
}

/** The pointer arrow inscribed in a circle and a square, measured: a proportion study. */
export function cursorStudy(pen: Pen, cx: number, cy: number, R: number) {
  const c0 = pen.g({ class: 'c0', opacity: 0.55 });
  pen.el('circle', { cx, cy, r: R, fill: 'none', stroke: pen.ink, 'stroke-width': 0.6 }, c0);
  pen.el('rect', { x: cx - R * 0.88, y: cy - R * 0.88, width: R * 1.76, height: R * 1.76, fill: 'none', stroke: pen.ink, 'stroke-width': 0.5 }, c0);
  dashed(pen, c0, `M${cx - R - 16} ${cy}H${cx + R + 16} M${cx} ${cy - R - 16}V${cy + R + 16}`, 0.4, '6 3 1 3');
  stroke(pen, c0, `M${cx - R * 0.62} ${cy - R * 0.62}L${cx + R * 0.62} ${cy + R * 0.62} M${cx - R * 0.62} ${cy + R * 0.62}L${cx + R * 0.62} ${cy - R * 0.62}`, 0.35);
  // The classic pointer on a grid of 11.4 × 18.6, centred on the circle.
  const shape: P[] = [[0, 0], [0, 16], [3.8, 12.4], [6.6, 18.6], [9.2, 17.4], [6.5, 11.3], [11.4, 11.3]];
  const u = (R * 1.62) / 18.6;
  const pts = shape.map(([px, py]): P => [cx + (px - 5.7) * u, cy + (py - 9.3) * u]);
  const d = poly(pts);
  const g = pen.g();
  shade(pen, g, d, boxOf(pts), { gap: 2.4, mask: pen.crescent(cx, cy, R * 0.9, -R * 0.35, -R * 0.35, 1.02) });
  stroke(pen, g, d, 1.4);
  const inner = pts.map(([px, py]): P => [cx + (px - cx) * 0.8 - u * 0.6, cy + (py - cy) * 0.8 - u * 0.5]);
  stroke(pen, g, poly(inner), 0.5);
  // Its height measured in sixteen parts, the tip lettered.
  const mx = pts[0][0] - 18;
  let ticks = `M${mx} ${pts[0][1]}V${pts[3][1]}`;
  for (let i = 0; i <= 16; i++) ticks += `M${mx - (i % 4 ? 2 : 4)} ${pts[0][1] + (i * (pts[3][1] - pts[0][1])) / 16}h${i % 4 ? 4 : 8}`;
  stroke(pen, g, ticks, 0.5);
  dashed(pen, pen.g({ class: 'c0', opacity: 0.5 }), `M${pts[0][0]} ${pts[0][1]}A${R * 1.2} ${R * 1.2} 0 0 1 ${pts[0][0] + R * 1.2} ${pts[0][1] + R * 0.3}`, 0.45);
  pen.label(pts[0][0] + 6, pts[0][1] - 4, 'a', 15);
  pen.label(mx - 22, (pts[0][1] + pts[3][1]) / 2, 'xvi', 12);
  pen.note(cx - R, cy + R + 26, NOTES.cursor, 12.5);
}

/** A computer mouse as an anatomical study: body, buttons, wheel, and its cable for a tail. */
export function mouseStudy(pen: Pen, x: number, y: number, k = 1, rot = 0) {
  const g = frame(pen, x, y, k, rot);
  const c0 = pen.g({ class: 'c0', opacity: 0.55 }, g);
  dashed(pen, c0, 'M0 -78V80 M-56 6H56', 0.45, '6 3 1 3');
  pen.el('ellipse', { cx: 0, cy: 2, rx: 50, ry: 72, fill: 'none', stroke: pen.ink, 'stroke-width': 0.45, 'stroke-dasharray': '2 4' }, c0);
  const body = 'M0 -60C38 -60 42 -10 40 20C38 52 20 62 0 62C-20 62 -38 52 -40 20C-42 -10 -38 -60 0 -60Z';
  shade(pen, g, body, { x: -42, y: -62, w: 84, h: 126 }, { gap: 2.4, mask: pen.crescent(0, 0, 64, -24, -26, 1.02) });
  shade(pen, g, body, { x: -42, y: -62, w: 84, h: 126 }, { gap: 3, angle: -25, width: 0.45, mask: pen.crescent(0, 0, 64, -40, -44, 1.08) });
  stroke(pen, g, body, 1.3);
  stroke(pen, g, 'M0 -60V-16 M-39 -16Q0 -8 39 -16', 0.9);
  stroke(pen, g, 'M-5 -50h10v22h-10z', 0.9);
  stroke(pen, g, 'M-5 -45h10M-5 -40h10M-5 -35h10', 0.45);
  // The tail: a cable winding away, doubled for its thickness, ending in a plug.
  const tail = 'M0 -60C0 -100 -50 -96 -70 -128S-130 -190 -190 -170S-260 -120 -300 -150';
  stroke(pen, g, tail, 1.1);
  pen.el('path', { d: tail, fill: 'none', stroke: pen.ink, 'stroke-width': 0.5, transform: 'translate(2.4,1.6)' }, g);
  stroke(pen, g, 'M-300 -150l-14 -10l8 -12l14 10z M-312 -168l-6 -5M-306 -177l-6 -5', 0.9);
  text(pen, g, 10, -38, 'c', 15, 1);
  // The note stays level, whatever the mouse's turn.
  text(pen, g, -60, 92, NOTES.mouse, 13, 0.6, -rot);
}

/** A server network as an astrolabe: the rim marked in hours, a rete of nodes, the alidade. */
export function astrolabe(pen: Pen, cx: number, cy: number, R: number) {
  pen.construction(cx, cy, R * 0.92, { ext: 24, arcs: false });
  const g = pen.g();
  // Rim, shaded on its far side.
  const ring = `${circle(cx, cy, R)}${circle(cx, cy, R - 16)}`;
  const clip = pen.clip((c) => pen.el('path', { d: ring, 'clip-rule': 'evenodd' }, c));
  pen.hatch(g, { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R, gap: 2.2, angle: 50, len: [4, 8], width: 0.5, clip, mask: pen.crescent(cx, cy, R + 2, -R * 0.4, -R * 0.4, 1.06) });
  pen.el('circle', { cx, cy, r: R, fill: 'none', stroke: pen.ink, 'stroke-width': 1.5 }, g);
  pen.el('circle', { cx, cy, r: R - 16, fill: 'none', stroke: pen.ink, 'stroke-width': 0.9 }, g);
  pen.el('circle', { cx, cy, r: R - 34, fill: 'none', stroke: pen.ink, 'stroke-width': 0.6 }, g);
  let ticks = '';
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2 - Math.PI / 2;
    const r0 = i % 4 === 0 ? R - 16 : R - 6;
    ticks += `M${f([cx + Math.cos(a) * r0, cy + Math.sin(a) * r0])}L${f([cx + Math.cos(a) * R, cy + Math.sin(a) * R])}`;
  }
  stroke(pen, g, ticks, 0.5);
  const hours = ['XXIV', 'II', 'IV', 'VI', 'VIII', 'X', 'XII', 'XIV', 'XVI', 'XVIII', 'XX', 'XXII'];
  hours.forEach((h, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const r = R - 26;
    text(pen, g, cx + Math.cos(a) * r - h.length * 2.4, cy + Math.sin(a) * r + 4, h, 9, 0.85);
  });
  // The throne and its hanging ring.
  stroke(pen, g, `M${cx - 16} ${cy - R}Q${cx - 14} ${cy - R - 20} ${cx} ${cy - R - 22}Q${cx + 14} ${cy - R - 20} ${cx + 16} ${cy - R}`, 1.1);
  pen.el('circle', { cx, cy: cy - R - 36, r: 13, fill: 'none', stroke: pen.ink, 'stroke-width': 1.1 }, g);
  // The rete: servers as stars, joined by curved paths, around one central machine.
  const rnd = pen.rnd;
  const nodes: P[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3 + pen.jr(0.2);
    const r = (R - 40) * (0.42 + rnd() * 0.5);
    nodes.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  let links = '';
  nodes.forEach((n, i) => {
    const m: P = [(n[0] + cx) / 2 + pen.jr(14), (n[1] + cy) / 2 + pen.jr(14)];
    links += `M${f([cx, cy])}Q${f(m)} ${f(n)}`;
    const o = nodes[(i + 1) % nodes.length];
    const mo: P = [(n[0] + o[0]) / 2 + (n[0] + o[0] - 2 * cx) * 0.12, (n[1] + o[1]) / 2 + (n[1] + o[1] - 2 * cy) * 0.12];
    if (i % 2 === 0) links += `M${f(n)}Q${f(mo)} ${f(o)}`;
  });
  stroke(pen, g, links, 0.6);
  nodes.forEach(([nx, ny]) => {
    pen.el('circle', { cx: nx, cy: ny, r: 5.5, fill: 'none', stroke: pen.ink, 'stroke-width': 0.9 }, g);
    pen.el('circle', { cx: nx, cy: ny, r: 1.8, fill: pen.ink }, g);
  });
  // The central machine: a small rack, three drawers.
  stroke(pen, g, `M${cx - 11} ${cy - 15}h22v30h-22z M${cx - 11} ${cy - 5}h22 M${cx - 11} ${cy + 5}h22`, 1);
  // The alidade across the face, with its sight vanes.
  const a = 0.52;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const L = R - 20;
  const n: P = [-uy * 4, ux * 4];
  const bar: P[] = [[cx - ux * L + n[0], cy - uy * L + n[1]], [cx + ux * L + n[0], cy + uy * L + n[1]], [cx + ux * L - n[0], cy + uy * L - n[1]], [cx - ux * L - n[0], cy - uy * L - n[1]]];
  shade(pen, g, poly(bar), boxOf(bar), { gap: 1.6, angle: 20, len: [3, 6], width: 0.4, opacity: 0.8 });
  stroke(pen, g, poly(bar), 0.9);
  for (const sg of [-1, 1]) {
    const e: P = [cx + ux * L * 0.82 * sg, cy + uy * L * 0.82 * sg];
    stroke(pen, g, `M${f(add(e, n, 2.4))}L${f(add(e, n, -2.4))}`, 2.2);
  }
  pen.el('circle', { cx, cy, r: 3, fill: pen.ink }, g);
  pen.label(nodes[1][0] + 8, nodes[1][1] - 6, 'a', 14);
  pen.label(nodes[4][0] + 8, nodes[4][1] - 6, 'b', 14);
  pen.label(nodes[6][0] + 8, nodes[6][1] - 6, 'c', 14);
  pen.note(cx - R * 0.9, cy + R + 34, NOTES.astrolabe, 13);
}

/** An hourglass in its frame, the sand half run through: a timeout. Centre (cx, cy), `h` tall. */
export function hourglass(pen: Pen, cx: number, cy: number, h: number) {
  const g = pen.g();
  const w = h * 0.46;
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  const hw = w * 0.42;
  const glass = `M${cx - hw} ${y0}C${cx - w * 0.56} ${cy - h * 0.12} ${cx - 5} ${cy - 12} ${cx - 3} ${cy}C${cx - 5} ${cy + 12} ${cx - w * 0.56} ${cy + h * 0.12} ${cx - hw} ${y1}H${cx + hw}C${cx + w * 0.56} ${cy + h * 0.12} ${cx + 5} ${cy + 12} ${cx + 3} ${cy}C${cx + 5} ${cy - 12} ${cx + w * 0.56} ${cy - h * 0.12} ${cx + hw} ${y0}Z`;
  const glassClip = pen.clip((c) => pen.el('path', { d: glass }, c));
  // Sand: a heap below, what is left above, and the thread between.
  const heap = `M${cx - hw - 6} ${y1}Q${cx} ${y1 - h * 0.26} ${cx + hw + 6} ${y1}Z`;
  const heapClip = pen.clip((c) => pen.el('path', { d: heap }, c));
  const sandG = pen.g({ 'clip-path': `url(#${glassClip})` }, g);
  pen.hatch(sandG, { x: cx - hw - 6, y: y1 - h * 0.15, w: 2 * hw + 12, h: h * 0.15, gap: 1.6, angle: 35, len: [3, 6], width: 0.5, clip: heapClip });
  pen.hatch(sandG, { x: cx - hw - 6, y: cy - h * 0.2, w: 2 * hw + 12, h: h * 0.2, gap: 1.8, angle: 35, len: [3, 6], width: 0.5 });
  stroke(pen, g, `M${cx - hw * 0.9} ${cy - h * 0.2}Q${cx} ${cy - h * 0.17} ${cx + hw * 0.9} ${cy - h * 0.2}`, 0.6);
  stroke(pen, g, `M${cx} ${cy}V${y1 - h * 0.13}`, 0.6);
  stroke(pen, g, glass, 1.1);
  // The frame: plates top and bottom, turned posts.
  for (const py of [y0 - 10, y1]) {
    const plate: P[] = [[cx - w / 2 - 12, py], [cx + w / 2 + 12, py], [cx + w / 2 + 12, py + 10], [cx - w / 2 - 12, py + 10]];
    shade(pen, g, poly(plate), boxOf(plate), { gap: 1.8, angle: 70, len: [4, 7], width: 0.45 });
    stroke(pen, g, poly(plate), 1);
  }
  for (const px of [cx - w / 2 - 4, cx + w / 2 + 4]) {
    stroke(pen, g, `M${px - 2} ${y0}V${y1} M${px + 2} ${y0}V${y1} M${px - 4} ${cy}h8 M${px - 3.5} ${cy - h * 0.25}h7 M${px - 3.5} ${cy + h * 0.25}h7`, 0.8);
  }
  dashed(pen, pen.g({ class: 'c0', opacity: 0.5 }), `M${cx} ${y0 - 26}V${y1 + 24} M${cx - w} ${cy}H${cx + w}`, 0.4, '6 3 1 3');
  pen.label(cx + w / 2 + 14, cy + 5, 't', 15);
  pen.note(cx - w * 1.4, y1 + 34, NOTES.hourglass, 12.5);
}

/** A shopping cart built as a wooden goods cart: wicker basket, spoked wheels, a spring drum. */
export function cart(pen: Pen, x: number, y: number, k = 1) {
  const g = frame(pen, x, y, k);
  const c0 = pen.g({ class: 'c0', opacity: 0.55 }, g);
  dashed(pen, c0, 'M-30 0H330 M50 -22H180', 0.45, '6 3 1 3');
  for (const wx of [50, 180]) pen.el('circle', { cx: wx, cy: -22, r: 34, fill: 'none', stroke: pen.ink, 'stroke-width': 0.45, 'stroke-dasharray': '2 4' }, c0);
  // Ground shadow.
  const shadow: P[] = [[10, 0], [250, 0], [262, 10], [22, 10]];
  shade(pen, g, poly(shadow), boxOf(shadow), { gap: 2.6, width: 0.45, opacity: 0.6 });
  // The basket: wicker woven both ways, a rolled rim.
  const basket: P[] = [[-8, -160], [232, -160], [206, -58], [18, -58]];
  const bclip = pen.clip((c) => pen.el('path', { d: poly(basket) }, c));
  let weave = '';
  for (let i = -160; i < 260; i += 13) weave += `M${i} -160L${i + 102} -58 M${i + 102} -160L${i} -58`;
  pen.el('path', { d: weave, fill: 'none', stroke: pen.ink, 'stroke-width': 0.55, 'clip-path': `url(#${bclip})` }, g);
  shade(pen, g, poly(basket), { x: 120, y: -160, w: 120, h: 102 }, { gap: 2.2, angle: 70, len: [4, 8], width: 0.45, opacity: 0.8 });
  stroke(pen, g, poly(basket), 1.2);
  stroke(pen, g, 'M-12 -160H236 M-12 -166H236', 1);
  // Goods: two boxes and a round parcel riding above the rim.
  stroke(pen, g, 'M20 -160v-34h52v34 M20 -194l12 -10h52l-12 10 M84 -204v34l-12 10', 0.9);
  stroke(pen, g, 'M96 -160v-22h64v22 M96 -182l8 -8h64l-8 8 M168 -190v22l-8 8', 0.9);
  pen.el('circle', { cx: 196, cy: -180, r: 18, fill: 'none', stroke: pen.ink, 'stroke-width': 0.9 }, g);
  stroke(pen, g, 'M178 -180Q196 -170 214 -180 M196 -198V-162', 0.5);
  // Chassis, handle, the spring drum that drives it.
  stroke(pen, g, 'M14 -48H214 M14 -42H214', 1.1);
  stroke(pen, g, 'M232 -160L282 -214 M270 -222L296 -204', 1.4);
  let spiral = 'M118 -45';
  for (let t = 0; t < Math.PI * 6; t += 0.3) spiral += `L${(118 + Math.cos(t) * t * 0.9).toFixed(1)} ${(-45 + Math.sin(t) * t * 0.9).toFixed(1)}`;
  stroke(pen, g, spiral, 0.6);
  // Wheels: rim, felloe, hub and eight spokes; shade on the far side.
  for (const wx of [50, 180]) {
    const wy = -22;
    const r = 22;
    const wheel = circle(wx, wy, r);
    shade(pen, g, wheel, { x: wx - r, y: wy - r, w: 2 * r, h: 2 * r }, { gap: 2, mask: pen.crescent(wx, wy, r + 1, -8, -8, 1.02) });
    pen.el('circle', { cx: wx, cy: wy, r, fill: 'none', stroke: pen.ink, 'stroke-width': 1.3 }, g);
    pen.el('circle', { cx: wx, cy: wy, r: r - 4, fill: 'none', stroke: pen.ink, 'stroke-width': 0.7 }, g);
    pen.el('circle', { cx: wx, cy: wy, r: 4, fill: 'none', stroke: pen.ink, 'stroke-width': 1 }, g);
    let spokes = '';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      spokes += `M${f([wx + Math.cos(a) * 4, wy + Math.sin(a) * 4])}L${f([wx + Math.cos(a) * (r - 4), wy + Math.sin(a) * (r - 4)])}`;
    }
    stroke(pen, g, spokes, 0.7);
  }
  text(pen, g, 44, 30, 'a', 15, 1);
  text(pen, g, 174, 30, 'b', 15, 1);
  text(pen, g, 108, -60, 'molla', 10, 0.75);
  text(pen, g, -20, 56, NOTES.cart, 13);
}

/** A circuit laid out as a star fortress: bastions for ports, a keep for the chip, traces for streets. */
export function fortressCircuit(pen: Pen, cx: number, cy: number, R: number) {
  const g = pen.g();
  pen.construction(cx, cy, R, { ext: 20, arcs: false });
  const V: P[] = [];
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    V.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]);
  }
  const outline: P[] = [];
  const bastions: P[][] = [];
  V.forEach((v, i) => {
    const prev = V[(i + 4) % 5];
    const next = V[(i + 1) % 5];
    const toward = (o: P, t: number): P => [v[0] + (o[0] - v[0]) * t, v[1] + (o[1] - v[1]) * t];
    const out: P = [(v[0] - cx) / R, (v[1] - cy) / R];
    const s1 = toward(prev, 0.2);
    const s2 = toward(next, 0.2);
    const f1 = add(s1, out, R * 0.14);
    const f2 = add(s2, out, R * 0.14);
    const tip = add(v, out, R * 0.34);
    outline.push(s1, f1, tip, f2, s2);
    bastions.push([s1, f1, tip, f2, s2]);
  });
  // The moat, then the walls, the bastions hatched.
  const moat = outline.map(([px, py]): P => [cx + (px - cx) * 1.13, cy + (py - cy) * 1.13]);
  dashed(pen, pen.g({ class: 'c0', opacity: 0.55 }), poly(moat), 0.6, '3 3');
  bastions.forEach((b) => shade(pen, g, poly(b), boxOf(b), { gap: 2, angle: 45, len: [4, 8], width: 0.45 }));
  stroke(pen, g, poly(outline), 1.3);
  stroke(pen, g, poly(outline.map(([px, py]): P => [cx + (px - cx) * 0.93, cy + (py - cy) * 0.93])), 0.6);
  // The keep: a chip with its pins.
  const s = R * 0.3;
  stroke(pen, g, `M${cx - s} ${cy - s}h${2 * s}v${2 * s}h${-2 * s}z M${cx - s * 0.62} ${cy - s * 0.62}h${1.24 * s}v${1.24 * s}h${-1.24 * s}z`, 1);
  let pins = '';
  for (let i = 0; i < 6; i++) {
    const t = -s + ((i + 0.5) * 2 * s) / 6;
    pins += `M${cx + t} ${cy - s}v-7M${cx + t} ${cy + s}v7M${cx - s} ${cy + t}h-7M${cx + s} ${cy + t}h7`;
  }
  stroke(pen, g, pins, 0.8);
  shade(pen, g, `M${cx - s * 0.62} ${cy - s * 0.62}h${1.24 * s}v${1.24 * s}h${-1.24 * s}z`, { x: cx - s, y: cy - s, w: 2 * s, h: 2 * s }, { gap: 2.4, angle: 45, len: [4, 8], width: 0.45, opacity: 0.7 });
  // Traces: out from the keep, turning at forty-five degrees, ending in a via at each bastion.
  let traces = '';
  V.forEach((v) => {
    const dx = v[0] - cx;
    const dy = v[1] - cy;
    const start: P = Math.abs(dx) > Math.abs(dy) ? [cx + Math.sign(dx) * (s + 7), cy + dy * 0.18] : [cx + dx * 0.18, cy + Math.sign(dy) * (s + 7)];
    const end: P = [cx + dx * 0.78, cy + dy * 0.78];
    const bendAt: P = Math.abs(dx) > Math.abs(dy) ? [end[0] - Math.sign(dx) * Math.abs(end[1] - start[1]), start[1]] : [start[0], end[1] - Math.sign(dy) * Math.abs(end[0] - start[0])];
    traces += `M${f(start)}L${f(bendAt)}L${f(end)}`;
    pen.el('circle', { cx: end[0], cy: end[1], r: 3.6, fill: 'none', stroke: pen.ink, 'stroke-width': 0.9 }, g);
  });
  stroke(pen, g, traces, 0.8);
  pen.label(cx - 5, cy + 5, 'a', 14);
  pen.note(cx - R * 1.2, cy + R * 1.5 + 8, NOTES.fortress, 13);
}

/** The stack as a tower of floors, narrowing as it rises, a crane lifting the next block. */
export function tower(pen: Pen, cx: number, base: number, w: number, h: number) {
  const g = pen.g();
  const floors = 4;
  const fh = h / floors;
  const shadeFrom = 0.62;
  dashed(pen, pen.g({ class: 'c0', opacity: 0.55 }), `M${cx} ${base + 16}V${base - h - 90} M${cx - w * 0.8} ${base}H${cx + w * 0.8}`, 0.45, '6 3 1 3');
  for (let i = 0; i < floors; i++) {
    const fw = w * (1 - i * 0.17);
    const y = base - (i + 1) * fh;
    const x = cx - fw / 2;
    const body: P[] = [[x, y], [x + fw, y], [x + fw, y + fh], [x, y + fh]];
    shade(pen, g, poly(body), { x: x + fw * shadeFrom, y, w: fw * (1 - shadeFrom), h: fh }, { gap: 1.8, angle: 75, len: [5, 9], width: 0.45 });
    stroke(pen, g, poly(body), 1.1);
    stroke(pen, g, `M${x - 5} ${y}h${fw + 10} M${x - 3} ${y + 4}h${fw + 6}`, 0.8);
    // Arched openings along the floor.
    const n = Math.max(2, Math.round(fw / 26));
    let arches = '';
    for (let j = 0; j < n; j++) {
      const ax = x + ((j + 0.5) * fw) / n;
      const aw = Math.min(8, fw / n / 3);
      const top = y + fh * 0.32;
      arches += `M${ax - aw} ${y + fh - 4}V${top + aw}A${aw} ${aw} 0 0 1 ${ax + aw} ${top + aw}V${y + fh - 4}`;
    }
    stroke(pen, g, arches, 0.6);
    text(pen, g, cx - w / 2 - 26, y + fh * 0.62, ['i', 'ii', 'iii', 'iv'][i], 12, 0.85);
  }
  // The crane on the top floor: mast, boom, rope and the block it lifts.
  const top = base - h;
  stroke(pen, g, `M${cx + 8} ${top}V${top - 74} M${cx + 8} ${top - 74}L${cx - w * 0.75} ${top - 46} M${cx + 8} ${top - 50}L${cx - w * 0.45} ${top - 56}`, 1);
  stroke(pen, g, `M${cx - w * 0.62} ${top - 49}V${top - 8}`, 0.5);
  const block: P[] = [[cx - w * 0.62 - 12, top - 8], [cx - w * 0.62 + 12, top - 8], [cx - w * 0.62 + 12, top + 10], [cx - w * 0.62 - 12, top + 10]];
  shade(pen, g, poly(block), boxOf(block), { gap: 1.8, angle: 60, len: [3, 6], width: 0.45 });
  stroke(pen, g, poly(block), 0.9);
  pen.el('circle', { cx: cx + 8, cy: top - 74, r: 3, fill: 'none', stroke: pen.ink, 'stroke-width': 0.8 }, g);
  pen.label(cx - w * 0.62 - 6, top - 16, 'v', 13);
  pen.note(cx - w * 0.9, base + 30, NOTES.tower, 12.5);
}

/** A database as a stone cistern: drum, coursed bands, the water inside, a tap on its side. */
export function cistern(pen: Pen, cx: number, top: number, r: number, h: number) {
  const g = pen.g();
  const ry = r * 0.3;
  const body = `M${cx - r} ${top}V${top + h}A${r} ${ry} 0 0 0 ${cx + r} ${top + h}V${top}A${r} ${ry} 0 0 0 ${cx - r} ${top}Z`;
  shade(pen, g, body, { x: cx + r * 0.25, y: top - ry, w: r * 0.75, h: h + 2 * ry }, { gap: 1.9, angle: 78, len: [5, 9], width: 0.45 });
  pen.el('ellipse', { cx, cy: top, rx: r, ry, fill: 'none', stroke: pen.ink, 'stroke-width': 1.2 }, g);
  pen.el('ellipse', { cx, cy: top + 2, rx: r * 0.84, ry: ry * 0.78, fill: 'none', stroke: pen.ink, 'stroke-width': 0.6 }, g);
  stroke(pen, g, `M${cx - r * 0.7} ${top + 3}q${r * 0.12} -4 ${r * 0.24} 0t${r * 0.24} 0t${r * 0.24} 0t${r * 0.24} 0t${r * 0.24} 0`, 0.5);
  stroke(pen, g, `M${cx - r} ${top}V${top + h}A${r} ${ry} 0 0 0 ${cx + r} ${top + h}V${top}`, 1.2);
  // Two bands: the stacked discs of a database drum.
  let bands = '';
  let joints = '';
  for (let i = 1; i <= 2; i++) {
    const y = top + (h * i) / 3;
    bands += `M${cx - r} ${y}A${r} ${ry} 0 0 0 ${cx + r} ${y}`;
  }
  for (let i = 0; i < 3; i++) {
    const y0 = top + (h * i) / 3;
    for (let j = 0; j < 4; j++) {
      const t = -0.8 + ((j + (i % 2) * 0.5) * 1.6) / 3.5;
      const x = cx + t * r;
      const yy = y0 + ry * Math.sqrt(Math.max(0, 1 - t * t));
      joints += `M${x.toFixed(1)} ${yy.toFixed(1)}v${(h / 3 - 2).toFixed(1)}`;
    }
  }
  stroke(pen, g, bands, 0.9);
  stroke(pen, g, joints, 0.45);
  // The tap: a pipe from the lower band, a valve wheel on it.
  const py = top + (h * 2) / 3 + ry * 0.4;
  stroke(pen, g, `M${cx + r} ${py - 4}h30v18 M${cx + r} ${py + 4}h22v10`, 0.9);
  pen.el('circle', { cx: cx + r + 14, cy: py - 12, r: 7, fill: 'none', stroke: pen.ink, 'stroke-width': 0.8 }, g);
  stroke(pen, g, `M${cx + r + 7} ${py - 12}h14M${cx + r + 14} ${py - 19}v14M${cx + r + 14} ${py - 5}v1`, 0.6);
  stroke(pen, g, `M${cx + r + 26} ${py + 18}q-2 8 0 12`, 0.5, { 'stroke-dasharray': '2 3' });
  pen.label(cx - 5, top + h * 0.55, 'd', 14);
  pen.note(cx - r - 10, top + h + ry + 26, NOTES.cistern, 12.5);
}
