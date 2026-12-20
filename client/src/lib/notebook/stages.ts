import { NOTES } from './italian';
import { Pen, type PageOptions } from './draw';
import { astrolabe, binaryTree, cart, cistern, cursorStudy, fortressCircuit, hourglass, laptop, mouseStudy, tower } from './studies';

/**
 * One drawing per journey stage; each adds to the last (spec 2026-12-19, "Notebook journey").
 * `sheet` is the contact sheet's column (the site footer). The rest are one drawing per
 * other page: the writing index (`quill`), the end of a post (`quillRest`), contact
 * (`compass`) and the 404 (`labyrinth`). `about` frames the About card: the card covers its
 * middle (ABOUT_SLOT) and the studies show around it; `cart` and `fortress` sit beside the
 * two project headings (owner review rv2.0: "Renaissance mixed with modern IT").
 */
export type Stage = 'about' | 'exp' | 'work' | 'cart' | 'fortress' | 'stack' | 'sheet' | 'quill' | 'quillRest' | 'compass' | 'labyrinth';

/** Where the About card lies on the `about` drawing, in its units (one unit is 1px at the card's full width). */
export const ABOUT_SLOT = { x: 300, y: 200, w: 1050, h: 600 };

export const STAGE_SIZE: Record<Stage, { w: number; h: number }> = {
  about: { w: 1650, h: 1000 },
  exp: { w: 1200, h: 720 },
  work: { w: 1200, h: 600 },
  cart: { w: 560, h: 400 },
  fortress: { w: 560, h: 400 },
  stack: { w: 1200, h: 420 },
  sheet: { w: 560, h: 700 },
  quill: { w: 560, h: 420 },
  quillRest: { w: 600, h: 160 },
  compass: { w: 520, h: 560 },
  labyrinth: { w: 600, h: 600 },
};

// Seeds match the approved mockup's bands, so the hatching falls the same way.
const SEED: Record<Stage, number> = { about: 11, cart: 37, fortress: 41, exp: 20, work: 33, stack: 46, sheet: 72, quill: 85, quillRest: 91, compass: 103, labyrinth: 117 };

// Drawings sit on the page tone (no paper of their own: a paper rect would show the
// svg's edge); every page, footer included, is the same plain paper.
const PAGE: Record<Stage, Omit<PageOptions, 'w' | 'h'>> = {
  about: { ink: '#3a2410' },
  exp: { ink: '#3a2410' },
  work: { ink: '#2f2a40' },
  cart: { ink: '#3a2410' },
  fortress: { ink: '#3a2410' },
  stack: { ink: '#4a2c14' },
  sheet: { ink: '#3f220c' },
  quill: { ink: '#3a2410' },
  quillRest: { ink: '#3a2410' },
  compass: { ink: '#3a2410' },
  labyrinth: { ink: '#3a2410' },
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
  // Around the About card (ABOUT_SLOT): the machine top right, rising over the card's corner;
  // the pointer study and the binary tree down the right margin; the mouse below the card.
  // Nothing left of the card: the fixed section index lives there, and the stage scrolls past it.
  about(pen) {
    pen.sanguine(1480, 260, 120, 0.16);
    pen.sanguine(1460, 860, 120, 0.15);
    laptop(pen, 1262, 300, 0.9);
    cursorStudy(pen, 1440, 545, 74);
    binaryTree(pen, 1462, 995, 0.8, -0.08);
    mouseStudy(pen, 372, 880, 0.85, 135);
    pen.mirrorBlock(360, 112, 300, 4, 11, 0.5);
    pen.note(700, 126, NOTES.folio, 14);
    pen.mirrorBlock(470, 860, 280, 3, 10.5, 0.45);
  },
  // Beside the experience rows: the network as an astrolabe, a timeout as an hourglass.
  exp(pen) {
    pen.sanguine(1000, 300, 150, 0.17);
    astrolabe(pen, 975, 290, 168);
    hourglass(pen, 1125, 590, 170);
    pen.mirrorBlock(800, 560, 210, 4, 10.5, 0.5);
  },
  // Beside "Highlight projects": the goods cart.
  cart(pen) {
    pen.sanguine(330, 230, 120, 0.18);
    cart(pen, 150, 330, 1.2);
    pen.mirrorBlock(20, 40, 190, 3, 10.5, 0.5);
  },
  // Beside "Personal projects": the circuit as a fortress.
  fortress(pen) {
    pen.sanguine(300, 200, 110, 0.17);
    fortressCircuit(pen, 300, 190, 112);
    pen.mirrorBlock(20, 30, 160, 3, 10.5, 0.5);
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
  // Ivory: three gears meshing, hatched, a sanguine wash, Italian notes; the stack as a
  // tower of floors beside them, the data cistern before them.
  stack(pen) {
    const m = 4.2;
    const A = { x: 820, y: 236 };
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
    tower(pen, 1120, 380, 120, 250);
    cistern(pen, 640, 56, 52, 92);
  },
  // Parchment: the domed tempietto, dense mirror text, gears in the corner.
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
  // The writing index: a quill standing in its inkwell.
  quill(pen) {
    pen.construction(200, 300, 92, { ext: 20, arcs: false });
    pen.sanguine(230, 320, 110, 0.22);
    const mouth = pen.inkwell(200, 370);
    pen.quill(mouth.x + 4, mouth.y + 30, 520, 30, 32);
    pen.note(40, 410, NOTES.inkwell, 24);
    pen.mirrorBlock(330, 300, 200, 3, 10.5, 0.55);
  },
  // The end of a post: the quill laid down along a short rule.
  quillRest(pen) {
    const k = pen.g({ opacity: 0.7 });
    pen.line(k, 40, 128, 560, 128, 0.7);
    for (let x = 60; x <= 540; x += 40) pen.line(k, x, 124, x, 132, 0.5);
    pen.quill(96, 120, 540, 70, 22);
    pen.el('circle', { cx: 86, cy: 126, r: 3.2, fill: pen.ink, opacity: 0.8 });
    pen.note(400, 156, NOTES.finis, 20);
  },
  // Contact: open dividers measuring the way, and a letter sealed in wax.
  compass(pen) {
    const hinge = { x: 190, y: 70 };
    const { left, right } = pen.dividers(hinge.x, hinge.y, 290, 0.36);
    // The arc the free leg swings, laid out from the fixed one.
    const R = Math.hypot(right.x - left.x, right.y - left.y);
    const arc = (a0: number, a1: number) => `M${left.x + R * Math.cos(a0)} ${left.y + R * Math.sin(a0)}A${R} ${R} 0 0 1 ${left.x + R * Math.cos(a1)} ${left.y + R * Math.sin(a1)}`;
    const c = pen.g({ opacity: 0.55, class: 'c0' });
    pen.el('path', { d: arc(-0.75, 0.42), fill: 'none', stroke: pen.ink, 'stroke-width': 0.5, 'stroke-dasharray': '2 4' }, c);
    pen.el('path', { d: arc(-0.12, 0.12), fill: 'none', stroke: pen.ink, 'stroke-width': 0.8 });
    pen.note(hinge.x + 30, hinge.y + 6, NOTES.dividers, 20);
    pen.sanguine(330, 450, 120, 0.2);
    pen.envelope(190, 390, 280, 150, -5);
    pen.note(24, 552, NOTES.letter, 20);
  },
  // The 404: a labyrinth walked in from outside that ends against a wall.
  labyrinth(pen) {
    pen.construction(300, 300, 230, { ext: 20, arcs: false });
    pen.sanguine(300, 300, 90, 0.18);
    pen.labyrinth(300, 300, 6, 40, 30, 3);
    pen.note(28, 44, NOTES.deadEnd, 24);
  },
};

/** Draw a stage into an svg, replacing what was there. Same stage, same markup. */
export function drawStage(svg: SVGSVGElement, stage: Stage): void {
  const pen = new Pen(svg, `nb-${stage}-`, SEED[stage], { ...STAGE_SIZE[stage], ...PAGE[stage] });
  COMPOSE[stage](pen);
  pen.finish();
}
