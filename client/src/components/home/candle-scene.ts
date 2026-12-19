import { clamp, ease, lerp, range } from '@/lib/scroll-stage';
import { makeRng } from '@/lib/notebook/rng';
import { strokeSlice, type Pt } from '@/lib/notebook/hello';

/*
 * The home intro's scene (spec 2026-12-19-notebook-site-design.md, "Intro"): a Renaissance
 * study at night, painted in chiaroscuro after Georges de La Tour: a walnut desk, a tallow
 * candle in a brass chamberstick on the right, a parchment roll tied with a red cord in the
 * middle, a goose quill beside a pewter inkwell on the left. Nothing is outlined: form comes
 * from light and shade only. The first press lights the candle; the second zooms in while the
 * parchment unrolls and the quill writes "Hello" in iron-gall ink.
 *
 * The wood (CC0) and the paper (a public-domain scan of an old page, the site's own paper) are
 * photographs in public/textures; everything else is drawn. Performance: the desk and the
 * parchment sheet are painted once per resize (and again when a texture arrives) into
 * offscreen canvases. Each frame only composites them, draws the
 * quill, flame and ink, lays the candle's darkness and glow over it, and a film of grain.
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
const IRON_GALL = '#33210f';
const PAPER = '#f3ddb3';
const FLARE = 0.9;

/** A candle flame's brightness: deterministic sum of sines, always within [0.82, 1.12]. */
export function flicker(t: number): number {
  const wave = 0.5 * Math.sin(t * 7.3) + 0.3 * Math.sin(t * 13.1 + 1.7) + 0.2 * Math.sin(t * 23.7 + 0.4) * Math.sin(t * 1.9);
  return 0.97 + 0.14 * wave;
}

// Textures load once per page and are shared by every scene (home can be left and revisited).
const TEXTURE_SRC = { wood: '/textures/walnut.jpg', paper: '/textures/old-paper.jpg' } as const;
type TextureName = keyof typeof TEXTURE_SRC;
const textures: Partial<Record<TextureName, HTMLImageElement>> = {};
const waiting = new Set<() => void>();
const SHEET_MAX_PIXELS = 4_000_000;
function loadTextures(onLoad: () => void): void {
  waiting.add(onLoad);
  for (const name of Object.keys(TEXTURE_SRC) as TextureName[]) {
    if (textures[name] || typeof Image === 'undefined') continue;
    const img = new Image();
    textures[name] = img;
    img.decoding = 'async';
    img.onload = () => waiting.forEach((fn) => fn());
    img.src = TEXTURE_SRC[name];
  }
}
const ready = (name: TextureName) => {
  const img = textures[name];
  return img && img.complete && img.naturalWidth > 0 ? img : null;
};

type Layout = {
  W: number; H: number; S: number;
  deskTop: number; edge: number;
  candle: { x: number; base: number; h: number; w: number };
  flame: { x: number; y: number; h: number };
  scroll: { x: number; y: number; w: number; d: number; h: number };
  quill: { x: number; y: number; angle: number; len: number };
  well: { x: number; base: number; r: number; h: number };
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
    quill: { x: cx - 0.37 * S, y: scrollY + 0.085 * S, angle: -0.32, len: 0.24 * S },
    well: { x: cx - 0.4 * S, base: scrollY + 0.012 * S, r: 0.03 * S, h: 0.046 * S },
  };
}

/** A pattern of `img` scaled to `scale` canvas px per image px, or null where patterns are unavailable. */
function texturePattern(g: CanvasRenderingContext2D, img: HTMLImageElement, scale: number): CanvasPattern | null {
  const pattern = g.createPattern(img, 'repeat');
  if (!pattern) return null;
  if (typeof DOMMatrix !== 'undefined') pattern.setTransform(new DOMMatrix().scaleSelf(scale, scale));
  return pattern;
}

/** The desk, painted once: plaster wall, walnut top and front edge, inkwell and chamberstick, candle. */
function paintDesk(g: CanvasRenderingContext2D, L: Layout): void {
  const { W, H, S, deskTop, edge } = L;
  const { rnd } = makeRng(1797);
  const wood = ready('wood');

  // The wall: old lime plaster, nearly black, faintly mottled.
  g.fillStyle = '#140d08';
  g.fillRect(0, 0, W, deskTop);
  for (let i = 0; i < 40; i++) {
    const x = rnd() * W, y = rnd() * deskTop, r = S * (0.04 + rnd() * 0.16);
    const blot = g.createRadialGradient(x, y, 0, x, y, r);
    blot.addColorStop(0, rnd() < 0.5 ? 'rgba(70,48,30,.12)' : 'rgba(0,0,0,.25)');
    blot.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = blot;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // The desk top: walnut, grain running across, falling darker towards the wall.
  const top = wood ? texturePattern(g, wood, Math.max(0.5, S / 1100)) : null;
  g.fillStyle = top ?? '#4a2c16';
  g.fillRect(0, deskTop, W, H - deskTop);
  if (!top) {
    g.lineWidth = 0.8;
    for (let y = deskTop + 2; y < H; y += 2 + rnd() * 4) {
      g.strokeStyle = `rgba(20,10,4,${0.06 + rnd() * 0.12})`;
      g.beginPath();
      const amp = 0.6 + rnd() * 2, freq = 0.004 + rnd() * 0.01, phase = rnd() * 6;
      for (let x = 0; x <= W; x += 24) g.lineTo(x, y + Math.sin(x * freq + phase) * amp);
      g.stroke();
    }
  }
  // Old varnish: a warm brown glaze over the photograph, then depth.
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = 'rgb(150,96,58)';
  g.fillRect(0, deskTop, W, H - deskTop);
  g.globalCompositeOperation = 'source-over';
  const depth = g.createLinearGradient(0, deskTop, 0, edge);
  depth.addColorStop(0, 'rgba(8,4,2,.75)');
  depth.addColorStop(0.35, 'rgba(8,4,2,.25)');
  depth.addColorStop(1, 'rgba(8,4,2,0)');
  g.fillStyle = depth;
  g.fillRect(0, deskTop, W, edge - deskTop);
  // Where the wall meets the desk, a soft contact shadow.
  const meet = g.createLinearGradient(0, deskTop - S * 0.02, 0, deskTop + S * 0.015);
  meet.addColorStop(0, 'rgba(0,0,0,0)');
  meet.addColorStop(0.6, 'rgba(0,0,0,.6)');
  meet.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = meet;
  g.fillRect(0, deskTop - S * 0.02, W, S * 0.035);

  // The front edge: a worn lip catching a little light, then the apron in shadow.
  const front = g.createLinearGradient(0, edge, 0, H);
  front.addColorStop(0, 'rgba(255,196,128,.22)');
  front.addColorStop(0.02, 'rgba(40,20,8,.35)');
  front.addColorStop(0.25, 'rgba(10,5,2,.7)');
  front.addColorStop(1, 'rgba(5,2,1,.92)');
  g.fillStyle = front;
  g.fillRect(0, edge, W, H - edge);

  paintInkwell(g, L);
  paintCandle(g, L);
}

/** Soft elliptical shadow on the desk. */
function contactShadow(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, alpha: number): void {
  g.save();
  g.translate(x, y);
  g.scale(1, ry / rx);
  const shade = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  shade.addColorStop(0, `rgba(0,0,0,${alpha})`);
  shade.addColorStop(0.6, `rgba(0,0,0,${alpha * 0.5})`);
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = shade;
  g.fillRect(-rx, -rx, rx * 2, rx * 2);
  g.restore();
}

/** A squat pewter inkwell: dull metal, a dark mouth with a glint of ink. */
function paintInkwell(g: CanvasRenderingContext2D, L: Layout): void {
  const { x, base, r, h } = L.well;
  contactShadow(g, x + r * 0.5, base, r * 1.9, r * 0.5, 0.7);
  const pewter = (y0: number) => {
    const m = g.createLinearGradient(x - r, y0, x + r, y0);
    m.addColorStop(0, '#1d1b18');
    m.addColorStop(0.3, '#5d5a52');
    m.addColorStop(0.45, '#8c887c');
    m.addColorStop(0.6, '#4a473f');
    m.addColorStop(1, '#151412');
    return m;
  };
  // Body: a low drum swelling to a shoulder.
  g.fillStyle = pewter(base);
  g.beginPath();
  g.moveTo(x - r, base);
  g.bezierCurveTo(x - r * 1.08, base - h * 0.5, x - r * 0.9, base - h * 0.85, x - r * 0.55, base - h);
  g.lineTo(x + r * 0.55, base - h);
  g.bezierCurveTo(x + r * 0.9, base - h * 0.85, x + r * 1.08, base - h * 0.5, x + r, base);
  g.ellipse(x, base, r, r * 0.28, 0, 0, Math.PI);
  g.fill();
  // Shoulder ring and the mouth.
  g.fillStyle = pewter(base - h);
  g.beginPath(); g.ellipse(x, base - h, r * 0.58, r * 0.17, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#070504';
  g.beginPath(); g.ellipse(x, base - h, r * 0.38, r * 0.1, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(120,110,95,.35)';
  g.beginPath(); g.ellipse(x - r * 0.12, base - h + r * 0.02, r * 0.12, r * 0.025, 0, 0, Math.PI * 2); g.fill();
}

/** A brass chamberstick and a tallow candle with runs of wax. */
function paintCandle(g: CanvasRenderingContext2D, L: Layout): void {
  const { x, base, h, w } = L.candle;
  const { S } = L;
  const { rnd } = makeRng(4211);
  contactShadow(g, x + w * 0.6, base + w * 0.15, w * 3, w * 0.8, 0.75);
  const brass = (x0: number, x1: number, y: number) => {
    const b = g.createLinearGradient(x0, y, x1, y);
    b.addColorStop(0, '#2e1d08');
    b.addColorStop(0.28, '#8a6224');
    b.addColorStop(0.42, '#d8b066');
    b.addColorStop(0.55, '#8f6626');
    b.addColorStop(1, '#24170a');
    return b;
  };
  // The dish, its raised rim, and the ring handle.
  g.fillStyle = brass(x - w * 2.2, x + w * 2.2, base);
  g.beginPath(); g.ellipse(x, base, w * 2.2, w * 0.55, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(20,12,4,.55)';
  g.beginPath(); g.ellipse(x, base - w * 0.06, w * 1.9, w * 0.42, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = brass(x + w * 1.9, x + w * 3, base);
  g.lineWidth = w * 0.16;
  g.beginPath(); g.ellipse(x + w * 2.45, base - w * 0.05, w * 0.48, w * 0.32, 0, 0, Math.PI * 2); g.stroke();
  // The socket.
  g.fillStyle = brass(x - w * 0.7, x + w * 0.7, base);
  g.beginPath(); g.roundRect(x - w * 0.68, base - w * 0.75, w * 1.36, w * 0.75, w * 0.12); g.fill();
  g.fillStyle = brass(x - w * 0.8, x + w * 0.8, base);
  g.beginPath(); g.ellipse(x, base - w * 0.75, w * 0.8, w * 0.2, 0, 0, Math.PI * 2); g.fill();

  // The candle: tallow, round, lit from its own flame above and from the room on the left.
  const top = base - w * 0.75 - h;
  const wax = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  wax.addColorStop(0, '#8d7a58');
  wax.addColorStop(0.3, '#e9dcbc');
  wax.addColorStop(0.55, '#d9c8a0');
  wax.addColorStop(1, '#6a5a3e');
  g.fillStyle = wax;
  g.beginPath();
  g.moveTo(x - w / 2, base - w * 0.75);
  g.lineTo(x - w / 2, top + w * 0.08);
  // The rim is uneven where the flame has eaten it down.
  g.bezierCurveTo(x - w * 0.3, top - w * 0.05, x - w * 0.1, top + w * 0.12, x + w * 0.05, top + w * 0.06);
  g.bezierCurveTo(x + w * 0.25, top - w * 0.02, x + w * 0.4, top + w * 0.1, x + w / 2, top + w * 0.14);
  g.lineTo(x + w / 2, base - w * 0.75);
  g.closePath();
  g.fill();
  // The melt pool.
  g.fillStyle = 'rgba(120,96,58,.5)';
  g.beginPath(); g.ellipse(x, top + w * 0.1, w * 0.4, w * 0.09, 0, 0, Math.PI * 2); g.fill();
  // Runs of wax: narrow, irregular, catching light on one side.
  for (let i = 0; i < 4; i++) {
    const dx = (rnd() - 0.5) * w * 0.8, len = h * (0.12 + rnd() * 0.35), rw = w * (0.08 + rnd() * 0.07);
    const run = g.createLinearGradient(x + dx - rw, 0, x + dx + rw, 0);
    run.addColorStop(0, 'rgba(250,240,214,.85)');
    run.addColorStop(1, 'rgba(150,128,90,.6)');
    g.fillStyle = run;
    g.beginPath();
    g.moveTo(x + dx - rw, top + w * 0.08);
    g.lineTo(x + dx - rw * 0.8, top + len);
    g.quadraticCurveTo(x + dx, top + len + rw * 1.6, x + dx + rw * 0.8, top + len);
    g.lineTo(x + dx + rw, top + w * 0.08);
    g.fill();
  }
  // A drip pooled on the dish.
  g.fillStyle = 'rgba(190,170,130,.55)';
  g.beginPath(); g.ellipse(x - w * 0.75, base - w * 0.05, w * 0.3, w * 0.08, 0, 0, Math.PI * 2); g.fill();
  // The wick, burnt black and bent.
  g.strokeStyle = '#120a05';
  g.lineWidth = Math.max(1, S * 0.0022);
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, top + w * 0.08); g.quadraticCurveTo(x + 1, top - S * 0.008, x - 1.5, top - S * 0.016); g.stroke();
}

/** Draw `img` to fill the box like CSS `background: center / cover`. */
function drawCover(g: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number): void {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / k, sh = h / k;
  g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}

/**
 * The parchment sheet, painted once per resize: the site's own paper (a scan of an old page,
 * the same one behind every page), with its edges darkened where the roll has been handled.
 * Until the scan arrives: flat paper with drawn tides and foxing.
 */
function paintParchment(g: CanvasRenderingContext2D, w: number, h: number): void {
  const scan = ready('paper');
  if (scan) {
    drawCover(g, scan, 0, 0, w, h);
  } else {
    const { rnd } = makeRng(931);
    g.fillStyle = PAPER;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * w, y = rnd() * h, r = w * (0.06 + rnd() * 0.22);
      const tide = g.createRadialGradient(x, y, 0, x, y, r);
      tide.addColorStop(0, `rgba(150,104,48,${0.04 + rnd() * 0.06})`);
      tide.addColorStop(1, 'rgba(150,104,48,0)');
      g.fillStyle = tide;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  // Edges darkened by hands and years.
  const edge = Math.min(w, h) * 0.12;
  for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [
    [0, 0, edge, 0, 0, 0, edge, h], [w, 0, w - edge, 0, w - edge, 0, edge, h],
    [0, 0, 0, edge, 0, 0, w, edge], [0, h, 0, h - edge, 0, h - edge, w, edge],
  ] as const) {
    const burn = g.createLinearGradient(x0, y0, x1, y1);
    burn.addColorStop(0, 'rgba(110,66,24,.32)');
    burn.addColorStop(1, 'rgba(110,66,24,0)');
    g.fillStyle = burn;
    g.fillRect(rx, ry, rw, rh);
  }
}

/** Deckled sides: the parchment's left and right edges are never straight. */
function deckle(seed: number, n: number): number[] {
  const { jr } = makeRng(seed);
  return Array.from({ length: n + 1 }, () => jr(1));
}
const LEFT_EDGE = deckle(71, 24);
const RIGHT_EDGE = deckle(113, 24);

/** A parchment roll seen side-on: a cylinder in light and shade, its spiral showing at the ends. */
function drawRoller(c: CanvasRenderingContext2D, L: Layout, cy: number, tied: boolean): void {
  const { x, w, d } = L.scroll;
  const x0 = x - d * 0.12, x1 = x + w + d * 0.12;
  // The roll is the same old paper as the sheet: the scan first, then the cylinder's light and shade.
  const scan = ready('paper');
  if (scan) {
    drawCover(c, scan, x0, cy - d / 2, x1 - x0, d);
  } else {
    c.fillStyle = PAPER;
    c.fillRect(x0, cy - d / 2, x1 - x0, d);
  }
  const body = c.createLinearGradient(0, cy - d / 2, 0, cy + d / 2);
  body.addColorStop(0, 'rgba(48,30,12,.78)');
  body.addColorStop(0.2, 'rgba(70,44,18,.18)');
  body.addColorStop(0.36, 'rgba(255,240,205,.16)');
  body.addColorStop(0.5, 'rgba(70,44,18,0)');
  body.addColorStop(0.72, 'rgba(60,36,14,.32)');
  body.addColorStop(1, 'rgba(24,14,5,.85)');
  c.fillStyle = body;
  c.fillRect(x0, cy - d / 2, x1 - x0, d);
  // Ends: the rolled layers, a dark core.
  for (const ex of [x0, x1]) {
    c.fillStyle = '#b8955e';
    c.beginPath(); c.ellipse(ex, cy, d * 0.2, d / 2, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(70,45,20,.55)';
    c.lineWidth = Math.max(0.5, d * 0.03);
    for (let k = 1; k <= 3; k++) { c.beginPath(); c.ellipse(ex, cy, d * 0.2 * (1 - k * 0.22), d / 2 * (1 - k * 0.22), 0, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = '#2a1c0c';
    c.beginPath(); c.ellipse(ex, cy, d * 0.04, d * 0.1, 0, 0, Math.PI * 2); c.fill();
  }
  if (!tied) return;
  // A red cord tied round the middle, its ends hanging over the front.
  const mid = x + w / 2;
  const cord = c.createLinearGradient(0, cy - d / 2, 0, cy + d / 2);
  cord.addColorStop(0, '#3e0f08');
  cord.addColorStop(0.4, '#9a3220');
  cord.addColorStop(1, '#2a0804');
  c.fillStyle = cord;
  c.fillRect(mid - d * 0.12, cy - d / 2, d * 0.24, d);
  c.strokeStyle = '#6e2012';
  c.lineWidth = d * 0.05;
  c.lineCap = 'round';
  // A small bow, then two loose ends lying on the desk.
  for (const side of [-1, 1] as const) {
    c.beginPath(); c.ellipse(mid + side * d * 0.2, cy + d * 0.18, d * 0.18, d * 0.09, side * 0.4, 0, Math.PI * 2); c.stroke();
  }
  c.beginPath(); c.moveTo(mid, cy + d * 0.22); c.bezierCurveTo(mid - d * 0.1, cy + d * 0.7, mid - d * 0.6, cy + d * 0.75, mid - d * 0.8, cy + d * 1.1); c.stroke();
  c.beginPath(); c.moveTo(mid, cy + d * 0.22); c.bezierCurveTo(mid + d * 0.15, cy + d * 0.8, mid + d * 0.5, cy + d * 0.9, mid + d * 0.55, cy + d * 1.25); c.stroke();
  c.fillStyle = '#4a1209';
  c.beginPath(); c.arc(mid, cy + d * 0.2, d * 0.07, 0, Math.PI * 2); c.fill();
}

/** The scroll: a tied roll on the desk, or the parchment unrolled to `u` (0..1). */
function drawScroll(c: CanvasRenderingContext2D, L: Layout, sheet: HTMLCanvasElement, u: number, hello: Pt[][]): void {
  const { x, y, w, d, h } = L.scroll;
  if (u <= 0) { drawRoller(c, L, y, true); return; }
  const bottom = y + h * u;
  const jag = w * 0.006;
  const outline = () => {
    c.beginPath();
    c.moveTo(x + LEFT_EDGE[0] * jag, y);
    const n = LEFT_EDGE.length - 1;
    for (let i = 1; i <= n; i++) c.lineTo(x + LEFT_EDGE[i] * jag, Math.min(bottom, y + (h * i) / n));
    c.lineTo(x + w + RIGHT_EDGE[n] * jag, bottom);
    for (let i = n; i >= 0; i--) c.lineTo(x + w + RIGHT_EDGE[i] * jag, Math.min(bottom, y + (h * i) / n));
    c.closePath();
  };
  // The sheet's shadow on the desk, offset away from the flame.
  c.save();
  c.translate(-L.S * 0.012, L.S * 0.01);
  outline();
  c.fillStyle = 'rgba(5,2,1,.45)';
  c.fill();
  c.restore();
  c.save();
  outline();
  c.clip();
  c.drawImage(sheet, x - jag, y, w + jag * 2, h);
  // Where the sheet is still curved from the roll, it falls into shade.
  const curl = c.createLinearGradient(0, bottom - d * 1.2, 0, bottom);
  curl.addColorStop(0, 'rgba(60,36,14,0)');
  curl.addColorStop(1, `rgba(60,36,14,${u < 1 ? 0.45 : 0.25})`);
  c.fillStyle = curl;
  c.fillRect(x - jag, bottom - d * 1.2, w + jag * 2, d * 1.2);
  if (hello.length) drawHello(c, L, hello);
  c.restore();
  drawRoller(c, L, y, false);
  if (u < 1) drawRoller(c, L, bottom, false);
}

/** Where the word sits on the open paper. */
function wordBox(L: Layout) {
  const { x, y, w, h } = L.scroll;
  const ww = w * 0.8, wh = ww / 2.6;
  return { x: x + w * 0.1, y: y + (h - wh) / 2 + h * 0.03, w: ww, h: wh };
}

/** Iron-gall ink, faded to brown: thick on downstrokes, hairline on upstrokes. */
function drawHello(c: CanvasRenderingContext2D, L: Layout, strokes: Pt[][]): void {
  const box = wordBox(L);
  const at = ([px, py]: Pt): Pt => [box.x + px * box.w, box.y + py * box.h];
  const thick = box.h * 0.042, thin = box.h * 0.008;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // Opaque ink: segments overlap at their round caps, and any transparency would bead.
  c.strokeStyle = IRON_GALL;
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

/**
 * A goose quill: hollow barrel and cut nib, a rachis curving to the tip, and the vane as
 * hundreds of fine barbs, wider on the outer side, with a few splits, down at the base.
 */
function drawQuill(c: CanvasRenderingContext2D, x: number, y: number, angle: number, len: number): void {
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

/** The flame: a blue root, a dark inner cone, a bright body and a reddening tip, all glowing. */
function drawFlame(c: CanvasRenderingContext2D, L: Layout, size: number, sway: number): void {
  const { x, y, h } = L.flame;
  const fh = h * size, fw = fh * 0.3;
  if (fh <= 0) return;
  const base = y + h * 0.45;
  const tipX = x + sway * fw * 0.7;
  const shape = (scale: number) => {
    const sh = fh * scale, sw = fw * scale;
    c.beginPath();
    c.moveTo(x, base + sh * 0.04);
    c.bezierCurveTo(x - sw, base - sh * 0.12, x - sw * 0.55, base - sh * 0.68, tipX, base - sh);
    c.bezierCurveTo(x + sw * 0.55, base - sh * 0.68, x + sw, base - sh * 0.12, x, base + sh * 0.04);
  };
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.shadowColor = 'rgba(255,150,50,.9)';
  c.shadowBlur = fh * 0.6;
  const outer = c.createLinearGradient(x, base, x, base - fh * 1.15);
  outer.addColorStop(0, 'rgba(60,90,220,.35)');
  outer.addColorStop(0.2, 'rgba(255,170,60,.55)');
  outer.addColorStop(1, 'rgba(200,70,20,0)');
  c.fillStyle = outer;
  shape(1.15);
  c.fill();
  c.shadowBlur = 0;
  const inner = c.createLinearGradient(x, base, x, base - fh);
  inner.addColorStop(0, 'rgba(255,240,200,.2)');
  inner.addColorStop(0.25, 'rgba(255,250,228,.95)');
  inner.addColorStop(0.65, 'rgba(255,214,120,.85)');
  inner.addColorStop(1, 'rgba(255,150,60,0)');
  c.fillStyle = inner;
  shape(0.8);
  c.fill();
  c.restore();
}

/** A tile of monochrome noise: the grain of an old painting, laid over every frame. */
function makeGrain(): HTMLCanvasElement | null {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 192;
  const g = tile.getContext('2d');
  const img = g?.createImageData?.(192, 192);
  if (!g || !img?.data) return null;
  const { rnd } = makeRng(303);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = rnd() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return tile;
}

/** Seconds since mount and the two presses drive the scene; scroll drives the hand-off. */
export function createCandleScene(canvas: HTMLCanvasElement): { resize(): void; draw(s: SceneState): void; dispose?(): void } | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const desk = document.createElement('canvas');
  const deskCtx = desk.getContext('2d');
  const sheet = document.createElement('canvas');
  const sheetCtx = sheet.getContext('2d');
  if (!deskCtx || !sheetCtx) return null;
  const grainTile = makeGrain();
  let grain: CanvasPattern | null = null;
  let L = layout(1, 1);
  let last: SceneState | null = null;

  function paint() {
    if (!deskCtx || !sheetCtx) return;
    const dpr = window.devicePixelRatio || 1;
    desk.width = Math.round(L.W * dpr); desk.height = Math.round(L.H * dpr);
    deskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintDesk(deskCtx, L);
    // The sheet is painted at the size it is seen fully zoomed in, so it stays crisp.
    // Capped at ~4 MP: the scan behind it is only ~1100 px wide, so more pixels add memory, not detail.
    const zoomed = Math.max(L.W / L.scroll.w, L.H / L.scroll.h) * 1.15;
    const k = Math.min(dpr * zoomed, 4096 / L.scroll.w, Math.sqrt(SHEET_MAX_PIXELS / (L.scroll.w * L.scroll.h)));
    sheet.width = Math.round(L.scroll.w * k); sheet.height = Math.round(L.scroll.h * k);
    sheetCtx.setTransform(k, 0, 0, k, 0, 0);
    paintParchment(sheetCtx, L.scroll.w, L.scroll.h);
  }

  let size = '';
  function resize() {
    if (!ctx) return;
    const W = Math.max(1, canvas.clientWidth), H = Math.max(1, canvas.clientHeight);
    const dpr = window.devicePixelRatio || 1;
    // Phones fire resize when the address bar slides; if nothing changed, keep what is painted.
    if (`${W}x${H}@${dpr}` === size) return;
    size = `${W}x${H}@${dpr}`;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    L = layout(W, H);
    paint();
    grain = grainTile ? ctx.createPattern(grainTile, 'repeat') : null;
  }

  function draw(s: SceneState) {
    if (!ctx) return;
    last = s;
    const { W, H, S, scroll, flame, quill, candle } = L;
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

    // Soft shadows lean away from the flame.
    if (lit !== null) {
      const dx = quill.x - flame.x;
      const qs = ctx.createRadialGradient(0, 0, 0, 0, 0, quill.len * 0.5);
      qs.addColorStop(0, 'rgba(0,0,0,.45)');
      qs.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.translate(quill.x + quill.len * 0.42 + Math.sign(dx) * S * 0.01, quill.y + S * 0.006);
      ctx.rotate(quill.angle * 0.7);
      ctx.scale(1, 0.1);
      ctx.fillStyle = qs;
      ctx.fillRect(-quill.len * 0.5, -quill.len * 0.5, quill.len, quill.len);
      ctx.restore();
    }

    // The quill rests by the inkwell, moves to the paper to write, and stays where it stopped.
    const strokes = strokeSlice(write);
    drawScroll(ctx, L, sheet, unroll, strokes);
    const box = wordBox(L);
    const nib = strokes.at(-1)?.at(-1);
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
      const reach = S * (0.98 + 0.9 * zoomP) * flick * flare;
      const lx = flame.x + (s.still ? 0 : (flick - 1) * S * 0.01), ly = flame.y;
      const dark = ctx.createRadialGradient(lx, ly, S * 0.02, lx, ly, Math.max(S * 0.03, reach));
      const a = 1 - ease(zoomIn);
      dark.addColorStop(0, 'rgba(13,8,5,0)');
      dark.addColorStop(0.3, `rgba(13,8,5,${0.12 * a})`);
      dark.addColorStop(0.68, `rgba(13,8,5,${0.62 * a})`);
      dark.addColorStop(1, `rgba(8,4,2,${0.97 * a})`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = dark;
      ctx.fillRect(-W * 2, -H * 2, W * 5, H * 5);
      // Warm light on what it reaches, and the wax glowing under the flame.
      const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, S * 0.45 * flick);
      glow.addColorStop(0, `rgba(255,170,80,${0.3 * flare})`);
      glow.addColorStop(0.4, `rgba(255,140,60,${0.1 * flare})`);
      glow.addColorStop(1, 'rgba(255,140,60,0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = glow;
      ctx.fillRect(lx - S * 0.5, ly - S * 0.5, S, S);
      const waxTop = candle.base - candle.w * 0.75 - candle.h;
      const wax = ctx.createLinearGradient(0, waxTop, 0, waxTop + candle.h * 0.35);
      wax.addColorStop(0, `rgba(255,190,110,${0.45 * flare})`);
      wax.addColorStop(1, 'rgba(255,190,110,0)');
      ctx.fillStyle = wax;
      ctx.fillRect(candle.x - candle.w / 2, waxTop, candle.w, candle.h * 0.35);
      ctx.globalCompositeOperation = 'source-over';
      drawFlame(ctx, L, Math.max(0, size), s.still ? 0 : (flick - 0.97) * 4);
    } else {
      // An unlit wick, a hint of where the light will come from.
      ctx.globalAlpha = 0.25 * fade;
      ctx.fillStyle = '#a8462a';
      ctx.fillRect(flame.x - 1, flame.y + flame.h * 0.4, 2, 2);
    }
    ctx.restore();

    // Grain over everything, in screen space, fading as the paper fills the screen.
    if (grain) {
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = 0.1 * (1 - ease(zoomIn) * 0.6);
      ctx.fillStyle = grain;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    // The last of the dive settles onto the site's own paper, so the hand-off has no seam.
    // Same paper, same crop as the page's fixed background (globals.css: center / cover).
    const settle = range(zoomIn, 0.6, 1);
    if (settle > 0) {
      ctx.save();
      ctx.globalAlpha = ease(settle);
      const scan = ready('paper');
      if (scan) drawCover(ctx, scan, 0, 0, W, H);
      else { ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
    }
  }

  resize();
  // When a texture arrives, repaint the desk and the sheet and show the same moment again.
  const onTexture = () => {
    if (!canvas.isConnected) { waiting.delete(onTexture); return; }
    paint();
    if (last) draw(last);
  };
  loadTextures(onTexture);
  // Leaving home lets the scene go: the shared texture list must not keep its canvases alive.
  const dispose = () => { waiting.delete(onTexture); };
  return { resize, draw, dispose };
}

/** Mix two #rrggbb colours. */
function mix(a: string, b: string, t: number): string {
  const ch = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(lerp(ch(a, i), ch(b, i), t))).join(',')})`;
}
