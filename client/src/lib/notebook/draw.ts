import { makeRng } from './rng';
import { MIRROR_TEXT } from './italian';

const NS = 'http://www.w3.org/2000/svg';
export const SANGUINE = '#a8462a';
const FELL = 'IM Fell English';

type Attrs = Record<string, string | number | null | undefined>;
type Box = { x: number; y: number; w: number; h: number };

export type PageOptions = {
  w: number;
  h: number;
  ink: string;
  /** Paper fill; null leaves the page background showing through. */
  paper?: string | null;
  /** Paper fibre, grain and foxing strength, 0–1. */
  noise?: number;
  /** Edge darkening, 0–1. */
  vignette?: number;
};

/**
 * A pen on one svg: a procedural Leonardo-style notebook drawing (original shapes,
 * short left-handed hatching, sanguine wash, mirror writing). Ported from the approved
 * mockup `.superpowers/brainstorm/27724-1797629255/content/journey-v2.html`.
 *
 * Deterministic: the same seed and id prefix always give the same markup.
 * Strokes get class `ln` (+ `h` hatching, `s` sanguine), fills and dashed lines `fade`,
 * construction groups `c0`; globals.css draws them in under `[data-drawn]`.
 */
export class Pen {
  readonly ink: string;
  readonly rnd: () => number;
  readonly jr: (a: number) => number;
  private readonly defs: SVGDefsElement;
  readonly art: SVGGElement;
  private readonly prefix: string;
  private uid = 0;
  private word = 0;

  constructor(svg: SVGSVGElement, prefix: string, seed: number, page: PageOptions) {
    const { w, h, ink, paper = null, noise = 0, vignette = 0 } = page;
    ({ rnd: this.rnd, jr: this.jr } = makeRng(seed));
    this.ink = ink;
    this.prefix = prefix;
    svg.innerHTML = '';
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    this.defs = this.el('defs', {}, svg) as SVGDefsElement;
    const p = prefix;
    this.defs.innerHTML = `
  <filter id="${p}paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .45  0 0 0 0 .3  0 0 0 0 .12  0 0 0 .22 0"/></filter>
  <filter id="${p}fib"><feTurbulence type="turbulence" baseFrequency=".004 .09" numOctaves="2" seed="9"/><feColorMatrix type="matrix" values="0 0 0 0 .5  0 0 0 0 .35  0 0 0 0 .15  0 0 0 .10 0"/></filter>
  <filter id="${p}ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="5" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter>
  <radialGradient id="${p}vig" cx="50%" cy="48%" r="70%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#5a3510" stop-opacity=".38"/></radialGradient>
  <radialGradient id="${p}fox"><stop offset="0" stop-color="#8a5a20" stop-opacity=".35"/><stop offset="1" stop-color="#8a5a20" stop-opacity="0"/></radialGradient>`;
    if (paper) this.el('rect', { x: 0, y: 0, width: w, height: h, fill: paper }, svg);
    if (noise) {
      this.el('rect', { x: 0, y: 0, width: w, height: h, filter: `url(#${p}fib)`, opacity: noise }, svg);
      this.el('rect', { x: 0, y: 0, width: w, height: h, filter: `url(#${p}paper)`, opacity: noise }, svg);
      const spots = Math.round((9 * noise * w * h) / 960000);
      for (let i = 0; i < spots; i++) {
        this.el('circle', { cx: this.rnd() * w, cy: this.rnd() * h, r: 8 + this.rnd() * 30, fill: `url(#${p}fox)`, opacity: noise }, svg);
      }
    }
    if (vignette) this.el('rect', { x: 0, y: 0, width: w, height: h, fill: `url(#${p}vig)`, opacity: vignette }, svg);
    this.art = this.el('g', { filter: `url(#${p}ink)`, class: 'draw' }, svg) as SVGGElement;
  }

  private id(kind: string) {
    return `${this.prefix}${kind}${this.uid++}`;
  }

  el(tag: string, attrs: Attrs, parent: Element = this.art): SVGElement {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, String(v));
    parent.appendChild(e);
    return e;
  }

  g(attrs: Attrs = {}, parent: Element = this.art) {
    return this.el('g', attrs, parent);
  }

  line(parent: Element, x1: number, y1: number, x2: number, y2: number, width = 0.8, color = this.ink, extra: Attrs = {}) {
    return this.el('path', { d: `M${x1} ${y1} L${x2} ${y2}`, stroke: color, 'stroke-width': width, fill: 'none', 'stroke-linecap': 'round', ...extra }, parent);
  }

  /** Prepare every stroke for the draw-in. Call once the drawing is complete. */
  finish() {
    this.art.querySelectorAll('path,circle,rect,ellipse').forEach((e) => {
      if (e.closest('defs,clipPath,mask')) return;
      const fill = e.getAttribute('fill');
      if (e.getAttribute('stroke-dasharray') || (fill && fill !== 'none')) {
        e.classList.add('fade');
        return;
      }
      e.setAttribute('pathLength', '1');
      e.classList.add('ln');
    });
  }

  clip(build: (clip: Element) => void) {
    const id = this.id('c');
    build(this.el('clipPath', { id }, this.defs));
    return id;
  }

  /** A disc with an offset disc cut out: shade lands on the crescent away from the light. */
  crescent(cx: number, cy: number, r: number, dx: number, dy: number, shrink = 1) {
    const id = this.id('m');
    const m = this.el('mask', { id, maskUnits: 'userSpaceOnUse', x: cx - r - 40, y: cy - r - 40, width: 2 * r + 80, height: 2 * r + 80 }, this.defs);
    this.el('circle', { cx, cy, r, fill: '#fff' }, m);
    this.el('circle', { cx: cx + dx, cy: cy + dy, r: r * shrink, fill: '#000' }, m);
    return id;
  }

  /** Short broken parallel strokes, like a left-handed pen. */
  hatch(parent: Element, opts: Box & { angle?: number; gap?: number; len?: [number, number]; width?: number; color?: string; opacity?: number; clip?: string; mask?: string }) {
    const { x, y, w, h, angle = 45, gap = 3.2, len = [7, 16], width = 0.55, color = this.ink, opacity = 1, clip, mask } = opts;
    const g = this.g({ 'clip-path': clip ? `url(#${clip})` : null, mask: mask ? `url(#${mask})` : null }, parent);
    const cx = x + w / 2;
    const cy = y + h / 2;
    const R = Math.hypot(w, h) / 2 + 10;
    const a = (angle * Math.PI) / 180;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const at = (u: number, v: number) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
    let d = '';
    for (let v = -R; v <= R; v += gap * (0.85 + this.rnd() * 0.3)) {
      let u = -R + this.rnd() * 8;
      while (u < R) {
        const L = len[0] + this.rnd() * (len[1] - len[0]);
        const o1 = this.jr(0.45);
        const o2 = this.jr(0.45);
        const [x1, y1] = at(u, v + o1);
        const [x2, y2] = at(u + L, v + o2);
        // The row spans the box's whole rotated circle: drop strokes wholly beside the box
        // (the clip would hide them anyway) so the markup stays proportional to the shape.
        const beside = (x1 < x && x2 < x) || (x1 > x + w && x2 > x + w) || (y1 < y && y2 < y) || (y1 > y + h && y2 > y + h);
        if (!beside) d += `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
        u += L + 1 + this.rnd() * 3.5;
      }
    }
    this.el('path', { d, stroke: color, 'stroke-width': width, fill: 'none', 'stroke-linecap': 'round', opacity, class: color === SANGUINE ? 's' : 'h' }, g);
    return g;
  }

  gear(cx: number, cy: number, teeth: number, module: number, rot: number, spokes = 6, shade = true) {
    const pr = (module * teeth) / 2;
    const R = pr + module;
    const r = pr - 1.25 * module;
    const g = this.g();
    const outline = gearPath(cx, cy, teeth, module, rot);
    if (shade) {
      const clip = this.clip((c) => this.el('path', { d: outline }, c));
      this.hatch(g, { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R, gap: 3, clip, mask: this.crescent(cx, cy, R, -R * 0.28, -R * 0.28, 1.02) });
      this.hatch(g, { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R, gap: 3.4, angle: -20, width: 0.5, clip, mask: this.crescent(cx, cy, R, -R * 0.5, -R * 0.5, 1.05) });
    }
    this.el('path', { d: outline, fill: 'none', stroke: this.ink, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }, g);
    this.el('circle', { cx, cy, r: r - module * 1.2, fill: 'none', stroke: this.ink, 'stroke-width': 0.9 }, g);
    this.el('circle', { cx, cy, r: r - module * 2.1, fill: 'none', stroke: this.ink, 'stroke-width': 0.6 }, g);
    const hub = Math.max(10, pr * 0.2);
    this.el('circle', { cx, cy, r: hub, fill: 'none', stroke: this.ink, 'stroke-width': 1.1 }, g);
    this.el('circle', { cx, cy, r: hub * 0.45, fill: 'none', stroke: this.ink, 'stroke-width': 0.9 }, g);
    const s = hub * 0.28;
    this.el('rect', { x: cx - s, y: cy - s, width: 2 * s, height: 2 * s, fill: this.ink, opacity: 0.85, transform: `rotate(${rot * 57},${cx},${cy})` }, g);
    for (let k = 0; k < spokes; k++) {
      const a = rot + (k * 2 * Math.PI) / spokes;
      const w = Math.max(3, pr * 0.05);
      const ox = -Math.sin(a) * w;
      const oy = Math.cos(a) * w;
      const r1 = hub;
      const r2 = r - module * 2.1;
      for (const sg of [1, -1]) {
        this.line(g, cx + Math.cos(a) * r1 + sg * ox, cy + Math.sin(a) * r1 + sg * oy, cx + Math.cos(a) * r2 + sg * ox * 1.6, cy + Math.sin(a) * r2 + sg * oy * 1.6, 0.9);
      }
      if (shade) {
        const pts = [
          [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1],
          [cx + Math.cos(a) * r2 + ox * 1.6, cy + Math.sin(a) * r2 + oy * 1.6],
          [cx + Math.cos(a) * r2 - ox * 1.6, cy + Math.sin(a) * r2 - oy * 1.6],
        ];
        const clip = this.clip((c) => this.el('path', { d: `M${pts.map(([px, py]) => `${px} ${py}`).join('L')}Z` }, c));
        const xs = pts.map((p) => p[0]);
        const ys = pts.map((p) => p[1]);
        const bx = Math.min(...xs);
        const by = Math.min(...ys);
        // Hatch the spoke's own box, not the whole gear: a thin spoke inside the gear's box drew ~7k clipped strokes.
        this.hatch(g, { x: bx, y: by, w: Math.max(...xs) - bx, h: Math.max(...ys) - by, gap: 2.2, angle: 60, len: [4, 8], width: 0.45, clip, opacity: 0.8 });
      }
    }
    return g;
  }

  /** Compass circle, square, axes and diagonals the drawing is laid out on. */
  construction(cx: number, cy: number, R: number, { ext = 40, arcs = true } = {}) {
    const ink = this.ink;
    const c = this.g({ opacity: 0.55, class: 'c0' });
    this.el('circle', { cx, cy, r: R + 30, fill: 'none', stroke: ink, 'stroke-width': 0.5, 'stroke-dasharray': '2 4' }, c);
    this.el('rect', { x: cx - R, y: cy - R, width: 2 * R, height: 2 * R, fill: 'none', stroke: ink, 'stroke-width': 0.45 }, c);
    this.line(c, cx - R - ext, cy, cx + R + ext, cy, 0.4, ink, { 'stroke-dasharray': '6 3 1 3' });
    this.line(c, cx, cy - R - ext, cx, cy + R + ext, 0.4, ink, { 'stroke-dasharray': '6 3 1 3' });
    this.line(c, cx - R * 0.71, cy - R * 0.71, cx + R * 0.71, cy + R * 0.71, 0.35);
    this.line(c, cx - R * 0.71, cy + R * 0.71, cx + R * 0.71, cy - R * 0.71, 0.35);
    if (arcs) {
      for (const t of [0.3, 0.62, 1.1, 1.6, 2.4]) {
        const r = R * 0.6 + t * R * 0.16;
        this.el('path', { d: `M${cx + r * Math.cos(-2.2 + t)} ${cy + r * Math.sin(-2.2 + t)}A${r} ${r} 0 0 1 ${cx + r * Math.cos(-2.0 + t)} ${cy + r * Math.sin(-2.0 + t)}`, fill: 'none', stroke: ink, 'stroke-width': 0.45 }, c);
      }
    }
    return c;
  }

  /** A round domed temple on eight columns: original, in the manner of a Renaissance study. */
  tempietto(tx: number, base: number, k = 1, shade = true) {
    const ink = this.ink;
    const T = this.g({ transform: `translate(${tx},${base}) scale(${k}) translate(${-tx},${-base})` });
    const dr = 118;
    this.el('path', { d: `M${tx - 170} ${base}h340v36h-340z M${tx - 186} ${base + 36}h372v16h-372z`, fill: 'none', stroke: ink, 'stroke-width': 1.1 }, T);
    if (shade) {
      const clip = this.clip((c) => this.el('rect', { x: tx - 170, y: base, width: 340, height: 52 }, c));
      this.hatch(T, { x: tx - 186, y: base, w: 372, h: 52, gap: 2.6, clip, opacity: 0.9 });
    }
    for (let i = -4; i <= 4; i++) {
      const x = tx + i * 36;
      this.el('rect', { x: x - 6, y: base - 150, width: 12, height: 150, fill: 'none', stroke: ink, 'stroke-width': 0.9 }, T);
      this.line(T, x - 9, base - 150, x + 9, base - 150, 1.2);
      this.line(T, x - 8, base, x + 8, base, 1.1);
      if (shade) {
        const clip = this.clip((c) => this.el('rect', { x: x + 1, y: base - 150, width: 5, height: 150 }, c));
        this.hatch(T, { x, y: base - 150, w: 7, h: 150, gap: 1.8, angle: 80, len: [6, 12], width: 0.45, clip });
      }
    }
    this.el('path', { d: `M${tx - 160} ${base - 150}h320v-14h-320z M${tx - 150} ${base - 164}h300v-8h-300z`, fill: 'none', stroke: ink, 'stroke-width': 1 }, T);
    this.el('path', { d: `M${tx - dr} ${base - 172}v-46h${2 * dr}v46`, fill: 'none', stroke: ink, 'stroke-width': 1 }, T);
    for (let i = -5; i <= 5; i++) this.el('rect', { x: tx + i * 20 - 4, y: base - 208, width: 8, height: 26, rx: 4, fill: 'none', stroke: ink, 'stroke-width': 0.6 }, T);
    const dy = base - 218;
    const domeTop = dy - dr * 1.05;
    this.el('path', { d: `M${tx - dr} ${dy}A${dr} ${dr * 1.05} 0 0 1 ${tx + dr} ${dy}`, fill: 'none', stroke: ink, 'stroke-width': 1.3 }, T);
    for (let q = 1; q < 6; q++) {
      const rx = dr * Math.cos((q * Math.PI) / 12);
      this.el('path', { d: `M${tx} ${domeTop}A${rx} ${dr * 1.05} 0 0 1 ${tx + rx} ${dy}`, fill: 'none', stroke: ink, 'stroke-width': 0.55 }, T);
      this.el('path', { d: `M${tx} ${domeTop}A${rx} ${dr * 1.05} 0 0 0 ${tx - rx} ${dy}`, fill: 'none', stroke: ink, 'stroke-width': 0.55 }, T);
    }
    for (let q = 1; q < 5; q++) {
      const yy = dy - dr * 1.05 * Math.sin((q * Math.PI) / 10);
      const hw = dr * Math.cos((q * Math.PI) / 10);
      this.el('path', { d: `M${tx - hw} ${yy}Q${tx} ${yy + 10} ${tx + hw} ${yy}`, fill: 'none', stroke: ink, 'stroke-width': 0.45 }, T);
    }
    if (shade) {
      const clip = this.clip((c) => this.el('path', { d: `M${tx - dr} ${dy}A${dr} ${dr * 1.05} 0 0 1 ${tx + dr} ${dy}Z` }, c));
      this.hatch(T, { x: tx - dr, y: dy - dr * 1.1, w: 2 * dr, h: dr * 1.1, gap: 2.6, clip, mask: this.crescent(tx, dy, dr * 1.05, -dr * 0.45, -dr * 0.2, 1.05) });
      this.hatch(T, { x: tx - dr, y: dy - dr * 1.1, w: 2 * dr, h: dr * 1.1, gap: 3, angle: -15, width: 0.45, clip, mask: this.crescent(tx, dy, dr * 1.05, -dr * 0.75, -dr * 0.35, 1.08) });
    }
    this.el('path', { d: `M${tx - 14} ${domeTop}v-34h28v34 M${tx - 20} ${domeTop - 34}h40 M${tx} ${domeTop - 34}q-12 -16 0 -30q12 14 0 30`, fill: 'none', stroke: ink, 'stroke-width': 0.9 }, T);
    this.line(T, tx, domeTop - 64, tx, domeTop - 84, 0.9);
    this.el('circle', { cx: tx, cy: domeTop - 88, r: 4, fill: 'none', stroke: ink, 'stroke-width': 0.8 }, T);
    this.line(T, tx + dr + 40, dy, tx + dr + 40, domeTop, 0.6);
    for (let i = 0; i <= 10; i++) this.line(T, tx + dr + 36, dy - i * dr * 0.105, tx + dr + 44, dy - i * dr * 0.105, 0.5);
    return { dy, dr };
  }

  /** Mirror-written Italian, as in Leonardo's notebooks. */
  mirrorBlock(x: number, y: number, w: number, lines: number, size = 11.5, opacity = 0.85) {
    const g = this.g({ transform: `translate(${x + w},${y}) scale(-1,1)` });
    for (let i = 0; i < lines; i++) {
      const last = i === lines - 1;
      const target = (w / (size * 0.42)) * (last ? 0.55 : 1);
      let s = '';
      while (s.length < target) s += MIRROR_TEXT[this.word++ % MIRROR_TEXT.length] + ' ';
      this.el('text', { x: 0, y: i * size * 1.32, 'font-family': FELL, 'font-style': 'italic', 'font-size': size, fill: this.ink, 'fill-opacity': opacity, textLength: last ? w * 0.55 : w, lengthAdjust: 'spacingAndGlyphs', transform: `rotate(${this.jr(0.5)})` }, g).textContent = s.trim();
    }
  }

  /** Restart the mirror text from its first word. */
  resetWords() {
    this.word = 0;
  }

  /** A letter label on the drawing (a, b, c, P…). */
  label(x: number, y: number, text: string, size = 17) {
    this.el('text', { x, y, 'font-family': FELL, 'font-style': 'italic', 'font-size': size, fill: this.ink }).textContent = text;
  }

  /** A faint Italian note. */
  note(x: number, y: number, text: string, size = 13, rot = 0) {
    this.el('text', { x, y, 'font-family': FELL, 'font-style': 'italic', 'font-size': size, fill: this.ink, 'fill-opacity': 0.6, transform: `rotate(${rot},${x},${y})` }).textContent = text;
  }

  /** A round sanguine (red chalk) wash. */
  sanguine(cx: number, cy: number, r: number, opacity = 0.25) {
    const clip = this.clip((c) => this.el('circle', { cx, cy, r }, c));
    this.hatch(this.art, { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, gap: 4.2, angle: 30, len: [10, 22], width: 1.1, color: SANGUINE, opacity, clip });
  }
}

export function gearPath(cx: number, cy: number, teeth: number, module: number, rot = 0) {
  const pr = (module * teeth) / 2;
  const R = pr + module;
  const r = pr - 1.25 * module;
  const p = (2 * Math.PI) / teeth;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const a = rot + i * p;
    const corners: [number, number][] = [[r, a - p * 0.3], [R, a - p * 0.16], [R, a + p * 0.16], [r, a + p * 0.3], [r, a + p * 0.7]];
    corners.forEach(([rr, aa], k) => {
      d += (i === 0 && k === 0 ? 'M' : 'L') + (cx + rr * Math.cos(aa)).toFixed(1) + ' ' + (cy + rr * Math.sin(aa)).toFixed(1);
    });
  }
  return d + 'Z';
}
