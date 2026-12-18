import { stack } from '@/content/stack';
import { NOTES } from './italian';
import { Pen, SANGUINE, type PageOptions } from './draw';

/** One drawing per journey stage; each adds to the last (spec 2026-12-19, "Notebook journey"). */
export type Stage = 'exp' | 'work' | 'stack' | 'contact' | 'footer';

export const STAGE_SIZE: Record<Stage, { w: number; h: number }> = {
  exp: { w: 1200, h: 400 },
  work: { w: 1200, h: 600 },
  stack: { w: 1200, h: 420 },
  contact: { w: 1200, h: 470 },
  footer: { w: 1200, h: 800 },
};

// Seeds match the approved mockup's bands, so the hatching falls the same way.
const SEED: Record<Stage, number> = { exp: 20, work: 33, stack: 46, contact: 59, footer: 72 };

// Section drawings sit on the page tone (no paper of their own: a paper rect would show
// the svg's edge); only the footer is a whole sheet.
const PAGE: Record<Stage, Omit<PageOptions, 'w' | 'h'>> = {
  exp: { ink: '#3552a8' },
  work: { ink: '#2f2a40' },
  stack: { ink: '#4a2c14' },
  contact: { ink: '#3f220c' },
  footer: { ink: '#3f220c', paper: '#eedcb4', noise: 1, vignette: 1 },
};

const tools = (area: string) => stack.find((s) => s.area === area)?.tools.map((t) => t.name).join(', ') ?? '';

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
  // The complete sheet: everything, with the weight that drives the train.
  footer(pen) {
    const ink = pen.ink;
    const m = 6.4;
    const A = { x: 330, y: 400 };
    const { b: B, c: C } = train(A, m);
    pen.construction(A.x, A.y, 232);
    pen.line(pen.g({ class: 'c0', opacity: 0.55 }), A.x, A.y, B.x, B.y, 0.5);
    pen.sanguine(A.x + 40, A.y + 50, 210, 0.28);
    pen.gear(A.x, A.y, 40, m, 0.04, 6);
    pen.gear(B.x, B.y, 16, m, Math.PI / 16 + 0.2, 4);
    pen.gear(C.x, C.y, 24, m, 0.11, 5);
    // Crank, drum and the weight P.
    const W = pen.g();
    pen.line(W, A.x, A.y, A.x - 150, A.y + 150, 1.2);
    pen.el('circle', { cx: A.x - 150, cy: A.y + 150, r: 7, fill: 'none', stroke: ink, 'stroke-width': 1 }, W);
    pen.line(W, A.x - 150, A.y + 150, A.x - 178, A.y + 150, 2);
    const drumX = A.x - 40;
    pen.line(W, drumX, A.y + 34, drumX, A.y + 300, 0.9);
    pen.line(W, drumX + 3, A.y + 34, drumX + 3, A.y + 300, 0.5);
    for (let i = 0; i < 26; i++) pen.line(W, drumX - 1.5, A.y + 40 + i * 10, drumX + 4.5, A.y + 46 + i * 10, 0.5);
    const wx = drumX - 38;
    const wy = A.y + 300;
    const weight = `M${wx} ${wy}h80l-8 64h-64z`;
    pen.el('path', { d: weight, fill: 'none', stroke: ink, 'stroke-width': 1.2 }, W);
    const wc = pen.clip((c) => pen.el('path', { d: weight }, c));
    pen.hatch(W, { x: wx, y: wy, w: 80, h: 64, gap: 2.4, clip: wc });
    pen.hatch(W, { x: wx + 40, y: wy, w: 40, h: 64, gap: 2.6, angle: -35, clip: wc });
    pen.label(wx + 28, wy + 40, 'P', 18);
    pen.label(A.x + 8, A.y - 14, 'a');
    pen.label(B.x + 8, B.y - 12, 'b');
    pen.label(C.x + 8, C.y - 12, 'c');
    pen.label(A.x + 238, A.y - 8, 'n');
    pen.label(A.x - 12, A.y - 270, 'm');
    pen.label(A.x - 196, A.y + 168, 'd');
    // The tempietto with its own wash.
    const tx = 900;
    const base = 582;
    const { dy, dr } = pen.tempietto(tx, base, 1);
    const tc = pen.clip((c) => pen.el('ellipse', { cx: tx + 30, cy: base - 120, rx: 230, ry: 200 }, c));
    pen.hatch(pen.art, { x: tx - 200, y: base - 320, w: 460, h: 400, gap: 4.6, angle: 28, len: [12, 24], width: 1.1, color: SANGUINE, opacity: 0.2, clip: tc });
    pen.label(tx + dr + 50, dy - dr * 0.5, 'h', 15);
    pen.resetWords();
    pen.mirrorBlock(40, 46, 300, 6);
    pen.mirrorBlock(36, 712, 190, 5, 10.5);
    pen.note(tx + dr + 56, dy - dr * 0.5 + 18, NOTES.domeHeight);
    pen.note(tx - 192, base - 6, NOTES.temple, 13, -90);
    pen.note(56, A.y + 74, NOTES.gearA);
    pen.note(B.x + 52, B.y - 58, NOTES.gearB, 12, -8);
    pen.note(C.x + 64, C.y + 40, NOTES.gearC, 12, 8);
    pen.note(wx + 90, wy + 20, NOTES.weight);
    pen.note(1112, 628, NOTES.folio, 15);
    // The gears carry the stack, in the owner's hand (English, like all real info).
    const hand = pen.g();
    const DARK = '#2a1406';
    const write = (x: number, y: number, text: string, anchor: 'start' | 'end' = 'start') => {
      pen.el('text', { x, y, 'font-family': 'Dancing Script', 'font-size': 19, 'font-weight': 500, fill: DARK, 'text-anchor': anchor }, hand).textContent = text;
    };
    const leader = (x1: number, y1: number, x2: number, y2: number) => pen.line(hand, x1, y1, x2, y2, 0.7, DARK, { 'stroke-dasharray': '1 3' });
    leader(A.x - 70, A.y - 120, 290, A.y - 226);
    write(56, A.y - 222, `a · backend: ${tools('backend')}`);
    leader(B.x - 5, B.y - 50, B.x - 30, B.y - 108);
    write(B.x - 36, B.y - 102, `b · frontend: ${tools('frontend')}`, 'end');
    leader(C.x - 10, C.y + 70, C.x - 30, C.y + 190);
    write(C.x - 36, C.y + 196, `c · data: ${tools('data')}`, 'end');
  },
};

/** Draw a stage into an svg, replacing what was there. Same stage, same markup. */
export function drawStage(svg: SVGSVGElement, stage: Stage): void {
  const pen = new Pen(svg, `nb-${stage}-`, SEED[stage], { ...STAGE_SIZE[stage], ...PAGE[stage] });
  COMPOSE[stage](pen);
  pen.finish();
}
