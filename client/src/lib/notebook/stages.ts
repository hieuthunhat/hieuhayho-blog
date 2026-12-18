import { NOTES } from './italian';
import { Pen, type PageOptions } from './draw';

/**
 * One drawing per journey stage; each adds to the last (spec 2026-12-19, "Notebook journey").
 * `sheet` is the contact sheet's column (the site footer). `contact` stays only while the
 * home page still has its own contact chapter (plan Task 7 removes it).
 */
export type Stage = 'exp' | 'work' | 'stack' | 'contact' | 'sheet';

export const STAGE_SIZE: Record<Stage, { w: number; h: number }> = {
  exp: { w: 1200, h: 400 },
  work: { w: 1200, h: 600 },
  stack: { w: 1200, h: 420 },
  contact: { w: 1200, h: 470 },
  sheet: { w: 560, h: 700 },
};

// Seeds match the approved mockup's bands, so the hatching falls the same way.
const SEED: Record<Stage, number> = { exp: 20, work: 33, stack: 46, contact: 59, sheet: 72 };

// Drawings sit on the page tone (no paper of their own: a paper rect would show the
// svg's edge); the sheet's parchment and vignette are CSS on the footer.
const PAGE: Record<Stage, Omit<PageOptions, 'w' | 'h'>> = {
  exp: { ink: '#3a2410' },
  work: { ink: '#2f2a40' },
  stack: { ink: '#4a2c14' },
  contact: { ink: '#3f220c' },
  sheet: { ink: '#3f220c' },
};

/** Meshing gears a (40 teeth), b (16) and c (24) around a, sharing one module. */
function train(a: { x: number; y: number }, module: number) {
  const dAB = (module * (40 + 16)) / 2;
  const b = { x: a.x + dAB * Math.cos(-0.42), y: a.y + dAB * Math.sin(-0.42) };
  const dBC = (module * (16 + 24)) / 2;
  const c = { x: b.x + dBC * Math.cos(0.95), y: b.y + dBC * Math.sin(0.95) };
  return { b, c };
}

const COMPOSE: Record<Stage, (pen: Pen) => void> = {
  // White page, blue graphite: only the construction of gear a.
  exp(pen) {
    const ink = pen.ink;
    pen.construction(960, 205, 150);
    pen.el('circle', { cx: 960, cy: 205, r: 120, fill: 'none', stroke: ink, 'stroke-width': 0.6, opacity: 0.6 }, pen.g({ class: 'c0' }));
    pen.el('circle', { cx: 960, cy: 205, r: 2, fill: ink }, pen.g({ class: 'c0' }));
    const k = pen.g({ opacity: 0.6 });
    pen.line(k, 960, 205, 1105, 95, 0.6);
    pen.line(k, 1105, 95, 1112, 60, 0.6);
    pen.el('circle', { cx: 1112, cy: 56, r: 3, fill: 'none', stroke: ink, 'stroke-width': 0.6 }, k);
    pen.note(1000, 388, NOTES.firstCircle, 13);
  },
  // Vellum: gear a outlined, unshaded; the first mirror-written block.
  work(pen) {
    const A = { x: 960, y: 250, n: 40, m: 5.2 };
    pen.construction(A.x, A.y, 180);
    pen.gear(A.x, A.y, A.n, A.m, 0.04, 6, false);
    const ang = -0.42;
    pen.el('circle', { cx: A.x + A.m * 28 * Math.cos(ang) + 60, cy: A.y + A.m * 28 * Math.sin(ang) - 30, r: A.m * 8, fill: 'none', stroke: pen.ink, 'stroke-width': 0.5, 'stroke-dasharray': '2 3' }, pen.g({ class: 'c0', opacity: 0.55 }));
    pen.label(A.x + 10, A.y - 14, 'a');
    pen.note(A.x - 30, A.y + 190, NOTES.gearA);
    pen.mirrorBlock(870, 520, 300, 4, 11, 0.7);
  },
  // Ivory: three gears meshing, hatched, a sanguine wash, Italian notes.
  stack(pen) {
    const m = 4.2;
    const A = { x: 880, y: 230 };
    const { b: B, c: C } = train(A, m);
    pen.construction(A.x, A.y, 110, { arcs: false });
    pen.sanguine(A.x + 30, A.y + 30, 150, 0.26);
    pen.gear(A.x, A.y, 40, m, 0.04, 6);
    pen.gear(B.x, B.y, 16, m, Math.PI / 16 + 0.2, 4);
    pen.gear(C.x, C.y, 24, m, 0.11, 5);
    pen.label(A.x + 8, A.y - 12, 'a', 15);
    pen.label(B.x + 6, B.y - 10, 'b', 15);
    pen.label(C.x + 6, C.y - 10, 'c', 15);
    pen.note(B.x + 36, B.y - 44, NOTES.gearB, 12, -8);
    pen.note(C.x + 48, C.y + 30, NOTES.gearC, 12, 8);
    pen.note(A.x - 150, A.y + 130, NOTES.gearA);
    pen.mirrorBlock(40, 350, 250, 4, 10.5, 0.6);
  },
  // Parchment: the domed tempietto, dense mirror text, gears in the corner.
  contact(pen) {
    pen.sanguine(1000, 280, 210, 0.22);
    pen.tempietto(990, 395, 0.78);
    pen.note(855, 452, NOTES.temple);
    pen.note(1100, 170, NOTES.domeHeight);
    const m = 4;
    const cx = 60;
    const cy = 470;
    pen.gear(cx, cy, 40, m, 0.2, 6);
    pen.gear(cx + m * 28 * Math.cos(-0.9), cy + m * 28 * Math.sin(-0.9), 16, m, 0.3, 4);
    pen.mirrorBlock(560, 30, 250, 5, 11, 0.8);
    pen.mirrorBlock(430, 410, 200, 3, 10, 0.6);
    pen.note(250, 455, NOTES.weight);
  },
  // The contact sheet's column, 560×700: the tempietto above, the train and its weight
  // below, one mirror block, and the footer's Italian notes, all inside the box.
  sheet(pen) {
    const ink = pen.ink;
    pen.mirrorBlock(20, 34, 128, 5, 10.5, 0.7);
    // The tempietto, scaled into the top of the column, with its own wash.
    const tx = 300;
    const base = 330;
    const k = 0.7;
    pen.sanguine(tx + 20, base - 150, 150, 0.2);
    const { dy, dr } = pen.tempietto(tx, base, k);
    const ruler = tx + (dr + 40) * k;
    const mid = base + (dy - dr * 0.5 - base) * k;
    pen.label(ruler + 10, mid - 6, 'h', 14);
    pen.note(ruler + 10, mid + 12, NOTES.domeHeight, 12);
    pen.note(tx - 144, base + 30, NOTES.temple, 11.5, -90);
    // The gear train with its construction, and the weight P that drives it.
    const m = 3.6;
    const A = { x: 190, y: 520 };
    const { b: B, c: C } = train(A, m);
    pen.construction(A.x, A.y, 108, { ext: 24 });
    pen.line(pen.g({ class: 'c0', opacity: 0.55 }), A.x, A.y, B.x, B.y, 0.5);
    pen.sanguine(A.x + 24, A.y + 30, 120, 0.24);
    pen.gear(A.x, A.y, 40, m, 0.04, 6);
    pen.gear(B.x, B.y, 16, m, Math.PI / 16 + 0.2, 4);
    pen.gear(C.x, C.y, 24, m, 0.11, 5);
    pen.label(A.x + 6, A.y - 10, 'a', 15);
    pen.label(B.x + 6, B.y - 9, 'b', 15);
    pen.label(C.x + 6, C.y - 9, 'c', 15);
    pen.note(B.x + 34, B.y - 40, NOTES.gearB, 11, -8);
    pen.note(C.x + 52, C.y + 12, NOTES.gearC, 11, 8);
    pen.note(A.x + 26, A.y + 136, NOTES.gearA, 12);
    const W = pen.g();
    const cord = A.x - 118;
    pen.line(W, cord, A.y - 4, cord, 600, 0.9);
    const weight = `M${cord - 22} 600h44l-5 36h-34z`;
    pen.el('path', { d: weight, fill: 'none', stroke: ink, 'stroke-width': 1.1 }, W);
    const wc = pen.clip((c) => pen.el('path', { d: weight }, c));
    pen.hatch(W, { x: cord - 22, y: 600, w: 44, h: 36, gap: 2.4, clip: wc });
    pen.label(cord - 6, 626, 'P', 15);
    pen.note(22, 668, NOTES.weight, 12);
    pen.note(496, 688, NOTES.folio, 15);
  },
};

/** Draw a stage into an svg, replacing what was there. Same stage, same markup. */
export function drawStage(svg: SVGSVGElement, stage: Stage): void {
  const pen = new Pen(svg, `nb-${stage}-`, SEED[stage], { ...STAGE_SIZE[stage], ...PAGE[stage] });
  COMPOSE[stage](pen);
  pen.finish();
}
