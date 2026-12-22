import { NOTES } from './italian';
import { Pen, type PageOptions } from './draw';
import { astrolabe, binaryTree, boxOf, cart, circle, cistern, cursorStudy, dashed, fortressCircuit, hourglass, laptop, mouseStudy, poly, shade, stroke, text, tower, type P } from './studies';
import { belt, braces, coin, dimension, eye, hanger, inset, keycap, rack, scaleBar, windRose } from './details';
import { beam, candle, capra, flight, framedPicture, key, openBook, pendulum, ratchet, spectacles, stitches, tackle } from './hoist';

/**
 * One drawing per journey stage; each adds to the last (spec 2026-12-19, "Notebook journey").
 * `sheet` is the contact sheet's column (the site footer). The rest are one drawing per
 * other page: the writing index (`quill`), the end of a post (`quillRest`), contact
 * (`compass`) and the 404 (`labyrinth`). `about` frames the About card: the card covers its
 * middle (ABOUT_SLOT) and the studies show around it; `cart` and `fortress` sit beside the
 * two project headings (owner review rv2.0: "Renaissance mixed with modern IT").
 */
export type Stage = 'about' | 'seam' | 'exp' | 'work' | 'cart' | 'fortress' | 'stack' | 'sheet' | 'quill' | 'quillRest' | 'compass' | 'labyrinth';

/** Where the About card lies on the `about` drawing, in its units (one unit is 1px at the card's full width). */
export const ABOUT_SLOT = { x: 300, y: 200, w: 1050, h: 600 };

export const STAGE_SIZE: Record<Stage, { w: number; h: number }> = {
  about: { w: 1650, h: 1000 },
  seam: { w: 1440, h: 820 },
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
const SEED: Record<Stage, number> = { about: 11, seam: 14, cart: 37, fortress: 41, exp: 20, work: 33, stack: 46, sheet: 72, quill: 85, quillRest: 91, compass: 103, labyrinth: 117 };

// Drawings sit on the page tone (no paper of their own: a paper rect would show the
// svg's edge); every page, footer included, is the same plain paper.
const PAGE: Record<Stage, Omit<PageOptions, 'w' | 'h'>> = {
  about: { ink: '#3a2410' },
  seam: { ink: '#3a2410' },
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

/** Where the margin's cord ties on (`in`, an eye) and leaves (`out`, under a pulley), in drawing units. */
export type Ports = { in?: P; out?: P };

/** The hinge of a laptop, magnified: three knuckles on a pin, the leaves screwed either side. */
function hingeDetail(pen: Pen, g: Element) {
  for (const [i, x0] of [-40, -13, 14].entries()) {
    const k: P[] = [[x0, -9], [x0 + 25, -9], [x0 + 25, 9], [x0, 9]];
    if (i !== 1) shade(pen, g, poly(k), boxOf(k), { gap: 1.6, angle: 80, len: [3, 6], width: 0.45 });
    stroke(pen, g, poly(k), 1);
  }
  stroke(pen, g, 'M-48 0H48 M-34 -9V-30H34V-9 M-34 9V30H34V9', 0.8);
  for (const [x, y] of [[-22, -20], [22, -20], [-22, 20], [22, 20]]) {
    pen.el('circle', { cx: x, cy: y, r: 3, fill: 'none', stroke: pen.ink, 'stroke-width': 0.8 }, g);
    stroke(pen, g, `M${x - 2} ${y}h4`, 0.6);
  }
}

/** A bastion in plan, magnified: two faces, two flanks, a gun port in each flank. */
function bastionDetail(pen: Pen, g: Element) {
  const b: P[] = [[-30, 26], [-30, 4], [-14, -4], [0, -32], [14, -4], [30, 4], [30, 26]];
  shade(pen, g, poly(b), boxOf(b), { gap: 1.8, angle: 45, len: [4, 7], width: 0.45 });
  stroke(pen, g, poly(b, false), 1.3);
  stroke(pen, g, poly(b.map(([x, y]): P => [x * 0.78, y * 0.78 + 4]), false), 0.6);
  stroke(pen, g, 'M-22 5l-6 -8 M22 5l6 -8', 1.2);
  dashed(pen, g, 'M-36 30H36', 0.5, '3 3');
}

/** A crane's hook and block, magnified. */
function hookDetail(pen: Pen, g: Element) {
  stroke(pen, g, 'M0 -40V-14 M-3 -40V-14', 0.7);
  stroke(pen, g, 'M-1.5 -14C-1.5 -4 8 -4 8 4C8 12 -4 14 -8 6', 1.3);
  const blk: P[] = [[-18, 10], [18, 10], [18, 34], [-18, 34]];
  shade(pen, g, poly(blk), boxOf(blk), { gap: 1.6, angle: 60, len: [3, 6], width: 0.45 });
  stroke(pen, g, `${poly(blk)}M-18 18H18M-6 10V34M6 10V34`, 0.9);
}

/** An Ionic capital, magnified: abacus, two volutes, the egg moulding below. */
function capitalDetail(pen: Pen, g: Element) {
  stroke(pen, g, 'M-34 -16H34V-10H-34Z M-28 -10Q0 -2 28 -10', 1);
  for (const sg of [-1, 1]) {
    let sp = `M${sg * 24} -6`;
    for (let t = 0; t < Math.PI * 4; t += 0.35) sp += `L${(sg * 22 + Math.cos(t) * (9 - t * 0.6) * sg).toFixed(1)} ${(2 + Math.sin(t) * (9 - t * 0.6)).toFixed(1)}`;
    stroke(pen, g, sp, 0.8);
  }
  stroke(pen, g, 'M-14 10h28 M-12 14v26 M12 14v26 M-6 14v26 M0 14v26 M6 14v26', 0.6);
  for (let x = -12; x <= 12; x += 6) pen.el('ellipse', { cx: x, cy: 7, rx: 2.4, ry: 3, fill: 'none', stroke: pen.ink, 'stroke-width': 0.6 }, g);
  shade(pen, g, 'M6 14h8v26h-8z', { x: 6, y: 14, w: 8, h: 26 }, { gap: 1.4, angle: 80, len: [3, 6], width: 0.4 });
}

/** A quill's split nib, magnified: the slit, its vent, the shoulders cut away. */
function nibDetail(pen: Pen, g: Element) {
  const nib = 'M-6 -36L-14 -6Q-8 20 0 38Q8 20 14 -6L6 -36Z';
  shade(pen, g, nib, { x: -14, y: -36, w: 28, h: 74 }, { gap: 1.6, angle: 70, len: [3, 6], width: 0.45, mask: pen.crescent(0, 0, 44, -16, -10, 1.02) });
  stroke(pen, g, nib, 1.2);
  stroke(pen, g, 'M0 38V4', 0.9);
  pen.el('circle', { cx: 0, cy: 0, r: 3, fill: 'none', stroke: pen.ink, 'stroke-width': 0.9 }, g);
  stroke(pen, g, 'M-6 -36Q0 -44 6 -36', 0.7);
  for (let y = 30; y < 44; y += 4) pen.el('circle', { cx: 2 + (y - 30) * 0.4, cy: y + 6, r: 0.9, fill: pen.ink }, g);
}

/** Drops of ink and a blot. */
function blots(pen: Pen, pts: [number, number, number][]) {
  const g = pen.g({ opacity: 0.85 });
  for (const [x, y, r] of pts) {
    const rim: string[] = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const rr = r * (1 + pen.jr(0.25));
      rim.push(`${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`);
    }
    pen.el('path', { d: `M${rim.join('L')}Z`, fill: pen.ink, 'fill-opacity': 0.75 }, g);
  }
}

/** A short beam the pulley of an `out` port hangs from: a hatched bracket. */
function bracket(pen: Pen, x: number, y: number, w = 40) {
  const g = pen.g();
  const b: P[] = [[x - w / 2, y - 6], [x + w / 2, y - 6], [x + w / 2, y], [x - w / 2, y]];
  shade(pen, g, poly(b), boxOf(b, 0), { gap: 1.6, angle: 45, len: [3, 6], width: 0.45 });
  stroke(pen, g, poly(b), 0.9);
  return [x, y] as P;
}

const COMPOSE: Record<Stage, (pen: Pen) => Ports> = {
  // Around the About card (ABOUT_SLOT): the machine top right, rising over the card's corner,
  // its hinge magnified beside it; the pointer study and the binary tree down the right margin;
  // the mouse, a key and a pair of braces below the card. The cord leaves from a pulley under
  // the card's right corner. Nothing left of the card: the fixed section index lives there.
  about(pen) {
    pen.sanguine(1480, 260, 120, 0.16);
    pen.sanguine(1460, 860, 120, 0.15);
    pen.sanguine(900, 150, 70, 0.14);
    // The machine and the tree stop at x 1500, what a 1366px window still shows of the drawing.
    const [lx, ly, lk] = [1205, 300, 0.75];
    laptop(pen, lx, ly, lk);
    dimension(pen, [lx, ly], [lx + 250 * lk, ly + 34 * lk], 44, 'xiv pollici');
    inset(pen, 1130, 100, 48, [lx + 96 * lk, ly - 52 * lk], (g) => hingeDetail(pen, g), 'e');
    pen.note(1040, 172, NOTES.hinge, 12);
    keycap(pen, 862, 128, 34, 'H');
    cursorStudy(pen, 1440, 545, 74);
    binaryTree(pen, 1388, 995, 0.7, -0.08);
    mouseStudy(pen, 372, 880, 0.85, 135);
    braces(pen, 1000, 900, 78);
    scaleBar(pen, 520, 960, 210, 4);
    pen.mirrorBlock(360, 112, 300, 4, 11, 0.5);
    pen.note(700, 126, NOTES.folio, 14);
    pen.mirrorBlock(470, 860, 280, 3, 10.5, 0.45);
    // Owner review, second round: about 40% more. The candle the intro was lit by, the reading
    // the Hobby tab speaks of (spectacles, an open history book), a ratchet: the page only turns forward.
    pen.sanguine(820, 930, 60, 0.12);
    candle(pen, 822, 962, 62);
    spectacles(pen, 1140, 932, 15);
    openBook(pen, 330, 16, 118, -3);
    ratchet(pen, 762, 50, 20);
    const out = hanger(pen, bracket(pen, 1250, 852), 1262, 876, 11);
    return { out };
  },
  // The seam between About and Experience (hoist.ts): the two sheets sewn together; a hoist
  // on an A-frame lowers a framed picture by a block and tackle; the picture's flight to the
  // next page as a motion study down the right. It lies at the top of the Experience stage
  // while the section arrives, under the About drawing's last band, and gives way to "work.".
  // No ports: the margin's cord runs past it, from the About pulley to the astrolabe.
  seam(pen) {
    pen.sanguine(700, 500, 130, 0.15);
    pen.sanguine(420, 330, 90, 0.12);
    pen.sanguine(1160, 420, 90, 0.11);
    stitches(pen, 230, 1150, 96);
    // The A-frame on the left, the beam from its head to a post on the right.
    const ground = 620;
    const { head, drum } = capra(pen, 420, ground, 450);
    pen.construction(700, 400, 150, { ext: 30, arcs: false });
    beam(pen, 430, 910, head[1] + 8);
    const bm = pen.g();
    const post: P[] = [[890, head[1] + 24], [906, head[1] + 24], [906, ground], [890, ground]];
    shade(pen, bm, poly([[899, head[1] + 24], [906, head[1] + 24], [906, ground], [899, ground]]), boxOf(post), { gap: 1.6, angle: 85, len: [4, 8], width: 0.4 });
    stroke(pen, bm, `${poly(post)}M890 ${head[1] + 90}L830 ${head[1] + 24} M884 ${head[1] + 96}L824 ${head[1] + 30}`, 0.9);
    // Ground under each foot, soil hatched.
    for (const [x0, x1] of [[220, 640], [850, 960]]) {
      const soil: P[] = [[x0, ground + 8], [x1, ground + 8], [x1, ground + 20], [x0, ground + 20]];
      shade(pen, bm, poly(soil), boxOf(soil, 0), { gap: 2.6, len: [4, 9], width: 0.4, opacity: 0.7 });
      stroke(pen, bm, `M${x0} ${ground + 8}H${x1}`, 0.9);
    }
    // The block and tackle from the beam, the picture on its hook, the hauling part over the
    // A-frame's head sheave down to the windlass drum.
    const { haul, hook } = tackle(pen, 700, head[1] + 44, 40);
    stroke(pen, pen.g(), `M700 ${head[1] + 24}V${head[1] + 28}`, 1.2);
    stroke(pen, pen.g(), `M${haul[0]} ${haul[1]}Q${(haul[0] + 420) / 2} ${haul[1] - 40} 420 ${head[1]}A10 10 0 0 0 410 ${head[1] + 10}L${drum[0]} ${drum[1]}`, 0.8);
    const pic = framedPicture(pen, hook, 200, 140, 2);
    dimension(pen, [pic.x, pic.y + pic.h + 12], [pic.x + pic.w, pic.y + pic.h + 12], -18, 'i braccio e mezzo');
    pen.note(pic.x - 10, pic.y + pic.h + 70, NOTES.picture, 13);
    pen.note(752, head[1] + 86, NOTES.tackle, 12);
    pen.note(230, ground + 46, NOTES.capra, 12);
    inset(pen, 560, 256, 34, [700, head[1] + 70], (g) => {
      pen.el('circle', { cx: 0, cy: 0, r: 22, fill: 'none', stroke: pen.ink, 'stroke-width': 1.4 }, g);
      pen.el('circle', { cx: 0, cy: 0, r: 16, fill: 'none', stroke: pen.ink, 'stroke-width': 0.6 }, g);
      pen.el('circle', { cx: 0, cy: 0, r: 4, fill: 'none', stroke: pen.ink, 'stroke-width': 1 }, g);
      stroke(pen, g, 'M-26 40V0A26 26 0 0 1 26 0V40 M-22 40V2 M22 40V2', 0.8);
      let tw = '';
      for (let y = 6; y < 40; y += 5) tw += `M-28 ${y}l4 3M24 ${y}l4 3`;
      stroke(pen, g, tw, 0.5);
      shade(pen, g, `${circle(0, 0, 22)}${circle(0, 0, 16)}`, { x: -22, y: -22, w: 44, h: 44 }, { gap: 1.5, len: [3, 5], width: 0.4, mask: pen.crescent(0, 0, 23, -8, -8, 1.02) });
    }, 's');
    pen.note(520, 312, NOTES.sheave, 11);
    // The picture's flight to the next page, down the right of the sheet.
    flight(pen, [990, 262], [1210, 150], [1250, 700]);
    pen.note(1000, 180, NOTES.flight, 12, -12);
    pen.mirrorBlock(230, 700, 280, 4, 10.5, 0.5);
    pen.mirrorBlock(980, 610, 170, 3, 10.5, 0.45);
    scaleBar(pen, 600, 770, 160, 4);
    pen.note(1210, 800, 'F. 8 r.', 14);
    return {};
  },
  // Beside the experience rows: the network as an astrolabe hung from its ring, a server
  // cabinet below it, a timeout as an hourglass; a wind rose for the routes, the dial measured.
  exp(pen) {
    pen.sanguine(1000, 300, 150, 0.17);
    pen.sanguine(980, 610, 80, 0.12);
    astrolabe(pen, 975, 290, 168);
    dimension(pen, [1143, 122], [1143, 458], -34, 'ii palmi');
    windRose(pen, 772, 118, 30);
    rack(pen, 930, 556, 58, 100, 5);
    hourglass(pen, 1125, 590, 170);
    pen.note(800, 530, NOTES.sand, 11);
    stroke(pen, pen.g({ opacity: 0.6 }), 'M948 526Q1060 530 1112 584', 0.5);
    pen.mirrorBlock(760, 560, 150, 4, 10.5, 0.5);
    scaleBar(pen, 770, 700, 140);
    // Second round, about 40% more: the heartbeat as a pendulum, the access key, the sand
    // through the hourglass's neck magnified.
    pen.sanguine(1080, 60, 50, 0.1);
    pendulum(pen, 784, 200, 150, 0.1);
    key(pen, 1030, 54, 84, -16);
    inset(pen, 1052, 470, 22, [1125, 590], (g) => {
      stroke(pen, g, 'M-22 -24Q-4 -6 -3 0Q-4 6 -22 24 M22 -24Q4 -6 3 0Q4 6 22 24', 1);
      for (let i = 0; i < 16; i++) pen.el('circle', { cx: pen.jr(2.2), cy: -2 + i * 1.9, r: 0.7, fill: pen.ink }, g);
      for (let i = 0; i < 26; i++) pen.el('circle', { cx: pen.jr(14) * (i / 26), cy: 20 - (i / 26) * 6 + pen.jr(1), r: 0.7, fill: pen.ink }, g);
    }, 'g');
    pen.note(940, 520, NOTES.grain, 10.5);
    const out = hanger(pen, [1125, 685], 1125, 696, 8);
    return { in: [975, 77], out };
  },
  // Beside "Highlight projects": the goods cart, a wheel magnified, a florin for the price.
  cart(pen) {
    pen.sanguine(330, 230, 120, 0.18);
    pen.sanguine(80, 300, 60, 0.13);
    cart(pen, 150, 330, 1.2);
    inset(pen, 74, 298, 40, [210, 304], (g) => {
      pen.el('circle', { cx: 0, cy: 0, r: 30, fill: 'none', stroke: pen.ink, 'stroke-width': 1.6 }, g);
      pen.el('circle', { cx: 0, cy: 0, r: 25, fill: 'none', stroke: pen.ink, 'stroke-width': 0.7 }, g);
      pen.el('circle', { cx: 0, cy: 0, r: 6, fill: 'none', stroke: pen.ink, 'stroke-width': 1 }, g);
      let sp = '';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        sp += `M${(Math.cos(a) * 6).toFixed(1)} ${(Math.sin(a) * 6).toFixed(1)}L${(Math.cos(a) * 25).toFixed(1)} ${(Math.sin(a) * 25).toFixed(1)}`;
      }
      stroke(pen, g, sp, 0.9);
      shade(pen, g, `${circle(0, 0, 30)}${circle(0, 0, 25)}`, { x: -30, y: -30, w: 60, h: 60 }, { gap: 1.5, len: [3, 5], width: 0.4, mask: pen.crescent(0, 0, 31, -10, -10, 1.02) });
      pen.el('circle', { cx: 0, cy: 0, r: 2, fill: pen.ink }, g);
    }, 'a');
    coin(pen, 52, 178, 20);
    scaleBar(pen, 330, 384, 110, 4);
    pen.mirrorBlock(20, 40, 190, 3, 10.5, 0.5);
    eye(pen, 500, 52, 12);
    const out = hanger(pen, [407, 278], 446, 300, 8);
    return { in: [500, 52], out };
  },
  // Beside "Personal projects": the circuit as a fortress, a bastion magnified, a wind rose.
  fortress(pen) {
    pen.sanguine(300, 200, 110, 0.17);
    pen.sanguine(476, 86, 50, 0.12);
    fortressCircuit(pen, 300, 190, 112);
    inset(pen, 486, 84, 42, [430, 140], (g) => bastionDetail(pen, g), 'b');
    pen.note(444, 146, NOTES.bastion, 11);
    windRose(pen, 84, 238, 32);
    pen.mirrorBlock(20, 30, 160, 3, 10.5, 0.5);
    eye(pen, 300, 18, 14);
    const out = hanger(pen, [388, 311], 430, 340, 8);
    return { in: [300, 18], out };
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
    return {};
  },
  // Ivory: three gears meshing, hatched, a sanguine wash, Italian notes; the data cistern
  // feeding gear a by its pipe, gear c driving the tower's windlass by a belt; the cord comes
  // in at the crane's head and leaves under the tower.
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
    // The pipe from the cistern's tap down to gear a's rim.
    const pipe = pen.g();
    stroke(pen, pipe, 'M722 138V168Q722 196 748 200L770 204 M714 138V170Q714 204 746 208L768 212', 0.8);
    stroke(pen, pipe, 'M719 176h7 M735 199l4 7 M752 201l2 8', 0.5);
    pen.note(690, 232, NOTES.pipe, 11, 12);
    // The windlass at the tower's foot, belted to gear c.
    const drum: P = [1042, 356];
    pen.el('circle', { cx: drum[0], cy: drum[1], r: 12, fill: 'none', stroke: pen.ink, 'stroke-width': 1.1 });
    pen.el('circle', { cx: drum[0], cy: drum[1], r: 3, fill: pen.ink });
    belt(pen, [C.x, C.y], 12, drum, 12);
    pen.el('circle', { cx: C.x, cy: C.y, r: 12, fill: 'none', stroke: pen.ink, 'stroke-width': 0.7, 'stroke-dasharray': '2 2' });
    inset(pen, 1008, 70, 38, [1046, 130], (g) => hookDetail(pen, g), 'v');
    pen.note(944, 124, NOTES.crane, 11);
    scaleBar(pen, 760, 400, 160);
    eye(pen, 1128, 34, 10);
    const out = hanger(pen, [1180, 382], 1180, 394, 7);
    return { in: [1128, 34], out };
  },
  // Parchment: the domed tempietto, its capital magnified, dense mirror text, gears in the
  // corner. The cord ends here, tied to the lantern.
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
    dimension(pen, [tx - 170 * k, base + 52 * k], [tx + 170 * k, base + 52 * k], -16, 'xii braccia');
    inset(pen, 484, 128, 40, [400, 226], (g) => capitalDetail(pen, g), 'k');
    pen.note(30, 186, NOTES.dome, 11);
    stroke(pen, pen.g({ opacity: 0.6 }), 'M96 180Q200 120 290 30', 0.5, { 'stroke-dasharray': '2 3' });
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
    scaleBar(pen, 372, 612, 110, 4, false);
    pen.note(496, 688, NOTES.folio, 15);
    eye(pen, tx, 9, 8);
    return { in: [tx, 9] };
  },
  // The writing index: a quill standing in its inkwell, its nib magnified, a few blots.
  quill(pen) {
    pen.construction(200, 300, 92, { ext: 20, arcs: false });
    pen.sanguine(230, 320, 110, 0.22);
    pen.sanguine(90, 120, 60, 0.14);
    const mouth = pen.inkwell(200, 370);
    pen.quill(mouth.x + 4, mouth.y + 30, 520, 30, 32);
    inset(pen, 92, 118, 50, [250, 254], (g) => nibDetail(pen, g), 'n');
    braces(pen, 452, 214, 60);
    blots(pen, [[296, 384, 4], [312, 392, 2.2], [322, 386, 1.4], [120, 392, 2.6]]);
    pen.note(40, 410, NOTES.inkwell, 24);
    pen.mirrorBlock(330, 300, 200, 3, 10.5, 0.55);
    scaleBar(pen, 330, 360, 140, 6, false);
    const out = hanger(pen, bracket(pen, 500, 372, 30), 508, 386, 8);
    return { out };
  },
  // The end of a post: the quill laid down along a numbered rule, ink spent beside it.
  quillRest(pen) {
    const k = pen.g({ opacity: 0.7 });
    pen.line(k, 40, 128, 560, 128, 0.7);
    for (let x = 60; x <= 540; x += 40) pen.line(k, x, 124, x, 132, 0.5);
    const roman = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii'];
    roman.forEach((r, i) => text(pen, k, 60 + i * 80 - 3, 145, r, 9, 0.8));
    pen.sanguine(130, 110, 40, 0.16);
    pen.quill(96, 120, 540, 70, 22);
    pen.el('circle', { cx: 86, cy: 126, r: 3.2, fill: pen.ink, opacity: 0.8 });
    blots(pen, [[66, 116, 2], [74, 108, 1.2], [58, 122, 1]]);
    dimension(pen, [96, 120], [540, 70], 18, 'penna · i braccio');
    pen.note(400, 156, NOTES.finis, 20);
    const out = hanger(pen, [560, 128], 572, 136, 6);
    return { out };
  },
  // Contact: open dividers measuring the way, a wind rose for the route, a florin for the
  // postage, and a letter sealed in wax, the cord tied to its corner.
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
    windRose(pen, 430, 176, 38);
    coin(pen, 60, 190, 20);
    scaleBar(pen, 30, 384, 100, 4);
    pen.sanguine(330, 450, 120, 0.2);
    pen.envelope(190, 390, 280, 150, -5);
    pen.note(24, 552, NOTES.letter, 20);
    const out = hanger(pen, [470, 470], 488, 488, 8);
    return { out };
  },
  // The 404: a labyrinth walked in from outside that ends against a wall; a wind rose that
  // does not help, and the key that would.
  labyrinth(pen) {
    pen.construction(300, 300, 230, { ext: 20, arcs: false });
    pen.sanguine(300, 300, 90, 0.18);
    pen.labyrinth(300, 300, 6, 40, 30, 3);
    pen.note(28, 44, NOTES.deadEnd, 24);
    windRose(pen, 540, 64, 28);
    keycap(pen, 448, 548, 36, 'esc', NOTES.escape);
    scaleBar(pen, 40, 572, 150);
    const out = hanger(pen, [530, 530], 556, 548, 7);
    return { out };
  },
};

/** Draw a stage into an svg, replacing what was there. Same stage, same markup. */
export function drawStage(svg: SVGSVGElement, stage: Stage): Ports {
  const pen = new Pen(svg, `nb-${stage}-`, SEED[stage], { ...STAGE_SIZE[stage], ...PAGE[stage] });
  const ports = COMPOSE[stage](pen);
  pen.finish();
  // The margin's cord (components/layout/sheet-thread.tsx) reads where to tie on from here.
  for (const key of ['in', 'out'] as const) {
    const p = ports[key];
    if (p) svg.setAttribute(`data-port-${key}`, `${p[0].toFixed(1)} ${p[1].toFixed(1)}`);
    else svg.removeAttribute(`data-port-${key}`);
  }
  return ports;
}
