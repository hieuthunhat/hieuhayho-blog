import { clamp, ease, lerp, range } from '@/lib/scroll-stage';
import { makeRng } from '@/lib/notebook/rng';
import { strokeSlice, type Pt } from '@/lib/notebook/hello';

/*
 * The home intro's scene (spec 2026-12-19-notebook-site-design.md, "Intro"): a Renaissance
 * desk in the dark, a candle on the right, a rolled scroll in the middle, a quill on the left.
 * The first press lights the candle; the second zooms in while the scroll unrolls top to
 * bottom and the quill writes "Hello". Drawn in the notebook's ink-and-hatch language.
 *
 * Performance: the desk (wood, grain, hatch, candle body) is painted once per resize into an
 * offscreen canvas. Each frame only composites it, draws the scroll, quill, flame and ink,
 * and lays one radial darkness gradient (the candle's light) and one warm glow over it.
 */

export const TIMING = { fadeIn: 1.2, litReady: 1.0, zoom: [0, 1.6], unroll: [0.4, 2.4], write: [2.4, 4.8] } as const;
/** Seconds after the second press when Hello is fully written. */
export const HELLO_DONE = TIMING.write[1];

export type SceneState = {
  /** Seconds since the scene mounted. */
  t: number;
  /** Seconds since the first press (candle lit), null before it. */
  lit: number | null;
  /** Seconds since the second press (scroll opening), null before it. */
  open: number | null;
  /** 0..1 scroll hand-off: the camera dives into the open paper until it fills the screen. */
  zoomIn: number;
  /** Reduced motion: no flicker; the lit desk with the open scroll and Hello. */
  still?: boolean;
};

const DARK = '#0d0805';
const INK = '#3a2410';
const PAPER = '#f4ead2';
const SANGUINE = '#a8462a';
const FLARE = 0.9;

/** A candle flame's brightness: deterministic sum of sines, always within [0.82, 1.12]. */
export function flicker(t: number): number {
  const wave = 0.5 * Math.sin(t * 7.3) + 0.3 * Math.sin(t * 13.1 + 1.7) + 0.2 * Math.sin(t * 23.7 + 0.4) * Math.sin(t * 1.9);
  return 0.97 + 0.14 * wave;
}

type Layout = {
  W: number; H: number; S: number;
  deskTop: number; edge: number;
  candle: { x: number; base: number; h: number; w: number };
  flame: { x: number; y: number; h: number };
  scroll: { x: number; y: number; w: number; d: number; h: number };
  quill: { x: number; y: number; angle: number; len: number };
};

function layout(W: number, H: number): Layout {
  const S = Math.min(W, H * 1.25);
  const cx = W / 2;
  const deskTop = H * 0.5;
  const scrollY = H * 0.6;
  const candleH = 0.2 * S;
  const candle = { x: cx + 0.3 * S, base: scrollY + 0.03 * S, h: candleH, w: 0.036 * S };
  const sw = 0.36 * S;
  return {
    W, H, S, deskTop, edge: H * 0.88, candle,
    flame: { x: candle.x, y: candle.base - candleH - 0.03 * S, h: 0.055 * S },
    scroll: { x: cx - sw / 2, y: scrollY, w: sw, d: 0.042 * S, h: sw * 0.62 },
    quill: { x: cx - 0.32 * S, y: scrollY + 0.05 * S, angle: -0.95, len: 0.24 * S },
  };
}

/** The desk, painted once: back wall, wooden top with grain and plank seams, front edge, candle body. */
function paintDesk(g: CanvasRenderingContext2D, L: Layout): void {
  const { W, H, S, deskTop, edge, candle } = L;
  const { rnd, jr } = makeRng(1797);
  g.fillStyle = '#1e140b';
  g.fillRect(0, 0, W, deskTop);
  g.strokeStyle = 'rgba(0,0,0,.35)';
  g.lineWidth = 1;
  for (let x = 0; x < W; x += 6 + rnd() * 10) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + jr(4), deskTop); g.stroke();
  }
  g.fillStyle = '#6a4020';
  g.fillRect(0, deskTop, W, edge - deskTop);
  // Planks run across; seams every few rows, grain as wavy hairlines.
  g.lineWidth = 0.8;
  for (let y = deskTop + 4; y < edge; y += 3 + rnd() * 4) {
    g.strokeStyle = `rgba(42,22,8,${0.12 + rnd() * 0.25})`;
    g.beginPath();
    const amp = 0.6 + rnd() * 2, freq = 0.004 + rnd() * 0.01, phase = rnd() * 6;
    for (let x = 0; x <= W; x += 24) g.lineTo(x, y + Math.sin(x * freq + phase) * amp);
    g.stroke();
  }
  g.strokeStyle = 'rgba(25,12,4,.8)';
  g.lineWidth = 1.6;
  for (const f of [0.31, 0.63, 0.86]) {
    const y = deskTop + (edge - deskTop) * f;
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + jr(2)); g.stroke();
  }
  // Knots.
  for (let i = 0; i < 4; i++) {
    const x = rnd() * W, y = deskTop + rnd() * (edge - deskTop);
    g.strokeStyle = 'rgba(30,15,5,.45)';
    for (let r = 3; r < 14; r += 3) { g.beginPath(); g.ellipse(x, y, r * 2.4, r, 0, 0, Math.PI * 2); g.stroke(); }
  }
  // The front edge, with a worn highlight and hatch shading.
  g.fillStyle = '#3c2210';
  g.fillRect(0, edge, W, H - edge);
  g.strokeStyle = 'rgba(214,160,96,.5)';
  g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(0, edge + 1); g.lineTo(W, edge + 1); g.stroke();
  g.strokeStyle = 'rgba(10,5,2,.5)';
  g.lineWidth = 0.7;
  for (let x = -H; x < W; x += 7) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + (H - edge) * 0.8, edge + 4); g.stroke(); }

  // Candleholder: a brass dish with a ring handle.
  const { x, base, h, w } = candle;
  g.fillStyle = '#8a6420';
  g.strokeStyle = '#2a1406';
  g.lineWidth = 1.2;
  g.beginPath(); g.ellipse(x, base, w * 2.2, w * 0.55, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(x + w * 2.4, base - w * 0.1, w * 0.55, w * 0.4, 0, 0, Math.PI * 2); g.stroke();
  // Candle body, wax drips, shaded on the side away from the viewer's light.
  g.fillStyle = '#efe3c4';
  g.beginPath();
  g.moveTo(x - w / 2, base); g.lineTo(x - w / 2, base - h);
  g.quadraticCurveTo(x, base - h - w * 0.25, x + w / 2, base - h);
  g.lineTo(x + w / 2, base); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(90,60,20,.35)';
  g.lineWidth = 0.6;
  for (let i = 0; i < 10; i++) {
    const yy = base - h + (i / 10) * h;
    g.beginPath(); g.moveTo(x + w * 0.1, yy); g.lineTo(x + w / 2, yy + w * 0.4); g.stroke();
  }
  g.fillStyle = '#e6d6b0';
  for (const [dx, len] of [[-0.35, 0.18], [0.2, 0.28], [0.42, 0.12]] as const) {
    g.beginPath(); g.ellipse(x + w * dx, base - h + h * len / 2, w * 0.09, h * len / 2, 0, 0, Math.PI * 2); g.fill();
  }
  // Wick.
  g.strokeStyle = '#1a0f06';
  g.lineWidth = Math.max(1, S * 0.002);
  g.beginPath(); g.moveTo(x, base - h - w * 0.1); g.quadraticCurveTo(x + 1, base - h - S * 0.012, x - 1, base - h - S * 0.02); g.stroke();
}

function drawQuill(c: CanvasRenderingContext2D, x: number, y: number, angle: number, len: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  // Local frame: nib at the origin, the shaft runs along +x.
  c.fillStyle = '#ece2c8';
  c.strokeStyle = INK;
  c.lineWidth = Math.max(0.8, len * 0.006);
  c.beginPath();
  c.moveTo(len * 0.22, 0);
  c.bezierCurveTo(len * 0.45, -len * 0.16, len * 0.85, -len * 0.14, len, -len * 0.02);
  c.bezierCurveTo(len * 0.8, len * 0.06, len * 0.45, len * 0.08, len * 0.22, 0);
  c.fill(); c.stroke();
  c.lineWidth = Math.max(0.5, len * 0.003);
  for (let i = 0; i < 9; i++) {
    const u = 0.3 + i * 0.075;
    c.beginPath(); c.moveTo(len * u, 0); c.lineTo(len * (u + 0.06), -len * (0.06 + 0.04 * Math.sin(u * 3))); c.stroke();
  }
  c.lineWidth = Math.max(1, len * 0.008);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(len, -len * 0.02); c.stroke();
  c.fillStyle = INK;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(len * 0.06, -len * 0.012); c.lineTo(len * 0.06, len * 0.012); c.closePath(); c.fill();
  c.restore();
}

/** The scroll: a roll on the desk, or a sheet unrolled to `u` (0..1) with its lower roller. */
function drawScroll(c: CanvasRenderingContext2D, L: Layout, u: number, hello: Pt[][], ink: number): void {
  const { x, y, w, d, h } = L.scroll;
  const roller = (cy: number) => {
    c.fillStyle = '#e2cf9f';
    c.strokeStyle = INK;
    c.lineWidth = Math.max(1, L.S * 0.0022);
    c.beginPath(); c.roundRect(x - d * 0.15, cy - d / 2, w + d * 0.3, d, d / 2); c.fill(); c.stroke();
    c.lineWidth = Math.max(0.6, L.S * 0.0012);
    for (const f of [0.25, 0.55]) { c.beginPath(); c.moveTo(x + d * 0.3, cy - d / 2 + d * f); c.lineTo(x + w - d * 0.3, cy - d / 2 + d * f); c.stroke(); }
    c.beginPath(); c.ellipse(x - d * 0.15, cy, d * 0.18, d / 2, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.ellipse(x + w + d * 0.15, cy, d * 0.18, d / 2, 0, 0, Math.PI * 2); c.stroke();
  };
  if (u <= 0) { roller(y); return; }
  const bottom = y + h * u;
  c.fillStyle = PAPER;
  c.strokeStyle = 'rgba(58,36,16,.55)';
  c.lineWidth = Math.max(0.8, L.S * 0.0015);
  c.beginPath(); c.rect(x, y, w, bottom - y); c.fill(); c.stroke();
  // Faint ruled guide lines and a sanguine margin, as on a notebook page.
  c.strokeStyle = 'rgba(58,36,16,.12)';
  for (let ry = y + h * 0.18; ry < bottom - 2; ry += h * 0.16) { c.beginPath(); c.moveTo(x + w * 0.06, ry); c.lineTo(x + w * 0.94, ry); c.stroke(); }
  c.strokeStyle = 'rgba(168,70,42,.35)';
  c.beginPath(); c.moveTo(x + w * 0.06, y + 4); c.lineTo(x + w * 0.06, bottom - 2); c.stroke();
  if (hello.length) drawHello(c, L, hello, ink);
  roller(y);
  if (u < 1) {
    roller(bottom);
  } else {
    // Fully open: the lower edge curls slightly.
    c.strokeStyle = 'rgba(58,36,16,.5)';
    c.beginPath(); c.moveTo(x, bottom); c.quadraticCurveTo(x + w / 2, bottom + d * 0.5, x + w, bottom); c.stroke();
  }
}

/** Where the word sits on the open paper. */
function wordBox(L: Layout) {
  const { x, y, w, h } = L.scroll;
  const ww = w * 0.8, wh = ww / 2.6;
  return { x: x + w * 0.1, y: y + (h - wh) / 2 + h * 0.03, w: ww, h: wh };
}

/** Ink: thick on downstrokes, thin on upstrokes, like a quill. */
function drawHello(c: CanvasRenderingContext2D, L: Layout, strokes: Pt[][], ink: number): void {
  const box = wordBox(L);
  const at = ([px, py]: Pt): Pt => [box.x + px * box.w, box.y + py * box.h];
  const thick = box.h * 0.045, thin = box.h * 0.012;
  c.save();
  c.globalAlpha *= ink;
  c.strokeStyle = INK;
  c.lineCap = 'round';
  for (const stroke of strokes) {
    for (let i = 1; i < stroke.length; i++) {
      const [ax, ay] = at(stroke[i - 1]), [bx, by] = at(stroke[i]);
      const down = clamp((by - ay) / (Math.hypot(bx - ax, by - ay) || 1));
      c.lineWidth = lerp(thin, thick, down);
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    }
  }
  c.restore();
}

function drawFlame(c: CanvasRenderingContext2D, L: Layout, size: number, sway: number): void {
  const { x, y, h } = L.flame;
  const fh = h * size, fw = fh * 0.34;
  const base = y + h * 0.45;
  const tipX = x + sway * fw * 0.6;
  c.save();
  const body = c.createLinearGradient(x, base, x, base - fh);
  body.addColorStop(0, 'rgba(90,120,255,.75)');
  body.addColorStop(0.18, '#fff6d8');
  body.addColorStop(0.55, '#ffcf6a');
  body.addColorStop(1, 'rgba(255,140,40,.2)');
  c.fillStyle = body;
  c.beginPath();
  c.moveTo(x, base);
  c.bezierCurveTo(x - fw, base - fh * 0.15, x - fw * 0.5, base - fh * 0.7, tipX, base - fh);
  c.bezierCurveTo(x + fw * 0.5, base - fh * 0.7, x + fw, base - fh * 0.15, x, base);
  c.fill();
  c.restore();
}

/** Seconds since mount and the two presses drive the scene; scroll drives the hand-off. */
export function createCandleScene(canvas: HTMLCanvasElement): { resize(): void; draw(s: SceneState): void } | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const desk = document.createElement('canvas');
  const deskCtx = desk.getContext('2d');
  if (!deskCtx) return null;
  let L = layout(1, 1);

  function resize() {
    if (!ctx || !deskCtx) return;
    const W = Math.max(1, canvas.clientWidth), H = Math.max(1, canvas.clientHeight);
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    desk.width = Math.round(W * dpr); desk.height = Math.round(H * dpr);
    deskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    L = layout(W, H);
    paintDesk(deskCtx, L);
  }

  function draw(s: SceneState) {
    if (!ctx) return;
    const { W, H, S, scroll, flame, quill } = L;
    const lit = s.still ? Infinity : s.lit;
    const open = s.still ? Infinity : s.open;
    const flick = s.still ? 1 : flicker(s.t);
    const fade = s.still ? 1 : ease(range(s.t, 0, TIMING.fadeIn));

    const zoomP = open === null ? 0 : ease(range(open, TIMING.zoom[0], TIMING.zoom[1]));
    const unroll = open === null ? 0 : ease(range(open, TIMING.unroll[0], TIMING.unroll[1]));
    const write = open === null ? 0 : range(open, TIMING.write[0], TIMING.write[1]);
    const zoomIn = clamp(s.zoomIn);

    // Camera: from the whole desk to the open paper, then (scrolling) into the paper itself.
    const paper = { x: scroll.x + scroll.w / 2, y: scroll.y + scroll.h / 2 };
    const fit = Math.min((W * 0.82) / scroll.w, (H * 0.8) / scroll.h);
    const cover = Math.max(W / scroll.w, H / scroll.h) * 1.15;
    const zoom = Math.pow(fit, zoomP) * Math.pow(cover / fit, zoomIn);
    const focusX = lerp(W / 2, paper.x, Math.max(zoomP, zoomIn));
    const focusY = lerp(H / 2, paper.y, Math.max(zoomP, zoomIn));

    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = zoomIn > 0 ? mix(DARK, PAPER, ease(zoomIn)) : DARK;
    ctx.fillRect(0, 0, W, H);
    ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-focusX, -focusY);

    // Before the light: the desk is only just there.
    ctx.globalAlpha = lit === null ? 0.07 * fade : 1;
    ctx.drawImage(desk, 0, 0, W, H);

    // Shadows lean away from the flame.
    if (lit !== null) {
      ctx.fillStyle = 'rgba(10,5,2,.45)';
      for (const [ox, oy, rx, ry] of [[paper.x, scroll.y + scroll.d * 0.4, scroll.w * 0.52, scroll.d * 0.5], [quill.x + quill.len * 0.4, quill.y + 6, quill.len * 0.45, quill.len * 0.05]] as const) {
        const dx = ox - flame.x, dy = oy - flame.y, d = Math.hypot(dx, dy) || 1;
        ctx.beginPath(); ctx.ellipse(ox + (dx / d) * S * 0.03, oy + (dy / d) * S * 0.012, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    // The quill rests on the left, moves to the paper to write, and stays where it stopped.
    const strokes = strokeSlice(write);
    drawScroll(ctx, L, unroll, strokes, 1);
    const box = wordBox(L);
    const lastStroke = strokes.at(-1);
    const nib = lastStroke?.at(-1);
    const toPaper = open === null ? 0 : ease(range(open, TIMING.write[0] - 0.5, TIMING.write[0]));
    const firstPoint = strokeSlice(0.001)[0]?.[0] ?? [0, 0];
    const target = nib ?? firstPoint;
    const lift = write >= 1 ? S * 0.02 : 0;
    const qx = lerp(quill.x, box.x + target[0] * box.w, toPaper);
    const qy = lerp(quill.y, box.y + target[1] * box.h, toPaper) - lift;
    drawQuill(ctx, qx, qy, lerp(quill.angle, -0.75, toPaper), quill.len);

    if (lit !== null) {
      const flare = s.still ? 1 : ease(range(lit, 0, FLARE));
      const size = s.still ? 1 : lit < FLARE ? lerp(0, 1.5, ease(range(lit, 0, FLARE * 0.5))) - 0.5 * ease(range(lit, FLARE * 0.5, FLARE)) : flick;
      // The candle's light: everything far from the flame falls back into the dark.
      const reach = S * (0.75 + 0.9 * zoomP) * flick * flare;
      const lx = flame.x + (s.still ? 0 : (flick - 1) * S * 0.01), ly = flame.y;
      const dark = ctx.createRadialGradient(lx, ly, S * 0.02, lx, ly, Math.max(S * 0.03, reach));
      const a = 1 - ease(zoomIn);
      dark.addColorStop(0, 'rgba(13,8,5,0)');
      dark.addColorStop(0.45, `rgba(13,8,5,${0.22 * a})`);
      dark.addColorStop(1, `rgba(13,8,5,${0.94 * a})`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = dark;
      ctx.fillRect(-W * 2, -H * 2, W * 5, H * 5);
      const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, S * 0.32 * flick);
      glow.addColorStop(0, `rgba(255,176,84,${0.28 * flare})`);
      glow.addColorStop(1, 'rgba(255,176,84,0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = glow;
      ctx.fillRect(lx - S * 0.4, ly - S * 0.4, S * 0.8, S * 0.8);
      ctx.globalCompositeOperation = 'source-over';
      drawFlame(ctx, L, Math.max(0, size), s.still ? 0 : (flick - 0.97) * 4);
    } else {
      // An unlit wick, a hint of where the light will come from.
      ctx.globalAlpha = 0.25 * fade;
      ctx.fillStyle = SANGUINE;
      ctx.fillRect(flame.x - 1, flame.y + flame.h * 0.4, 2, 2);
    }
    ctx.restore();
  }

  resize();
  return { resize, draw };
}

/** Mix two #rrggbb colours. */
function mix(a: string, b: string, t: number): string {
  const ch = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(lerp(ch(a, i), ch(b, i), t))).join(',')})`;
}
