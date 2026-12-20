import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { cordRoute, laneX, lengths, revealed, ropePaths, type Pt } from '@/lib/notebook/cord';
import { STAGE_NAME, NOTES } from '@/lib/notebook/italian';
import { clamp, range, usePrefersReducedMotion } from '@/lib/scroll-stage';

const NS = 'http://www.w3.org/2000/svg';
const INK = '#3a2410';
const PULLEY_R = 9;

/** A port's place on screen, from the `data-port-*` drawStage wrote on the drawing. */
function portOf(svg: SVGSVGElement, key: 'in' | 'out'): Pt | null {
  const raw = svg.getAttribute(`data-port-${key}`);
  const m = svg.getScreenCTM?.();
  if (!raw || !m) return null;
  const [x, y] = raw.split(' ').map(Number);
  const p = new DOMPoint(x, y).matrixTransform(m);
  return { x: p.x, y: p.y };
}

/** How far a drawing has drawn itself in, 0–1: its scrub phase, its timed draw-in, or done. */
function drawnOf(svg: SVGSVGElement, reduced: boolean): number {
  if (reduced) return 1;
  if (svg.hasAttribute('data-scrub')) return Number.parseFloat(svg.style.getPropertyValue('--p-ln')) || 0;
  return svg.hasAttribute('data-drawn') ? 1 : 0;
}

function shown(el: Element): boolean {
  if (!el.getClientRects().length) return false;
  const check = (el as Element & { checkVisibility?: (o: object) => boolean }).checkVisibility;
  return check ? check.call(el, { visibilityProperty: true }) : true;
}

type Link = { a: SVGSVGElement; b: SVGSVGElement };

/** Each drawing with an out port tied to the next drawing down the page with an in port. */
function linksOnPage(): Link[] {
  const links: Link[] = [];
  let from: SVGSVGElement | null = null;
  for (const svg of document.querySelectorAll<SVGSVGElement>('svg[data-notebook-stage]')) {
    if (!shown(svg)) continue;
    if (from && svg.hasAttribute('data-port-in')) links.push({ a: from, b: svg });
    if (svg.hasAttribute('data-port-out')) from = svg;
    else if (svg.hasAttribute('data-port-in')) from = null;
  }
  return links;
}

type Parts = { g: SVGGElement; strands: SVGPathElement; twist: SVGPathElement; pulleys: SVGGElement[]; note: SVGTextElement };

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent: Element): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  parent.appendChild(e);
  return e;
}

/** A guide pulley, centred on 0 0, the cord running down its left side: grooved wheel, hub, the bracket screwed to the margin on its right. */
function pulley(parent: Element): SVGGElement {
  const g = el('g', { opacity: 0 }, parent);
  el('path', { d: `M${PULLEY_R} 0H${PULLEY_R + 10}M${PULLEY_R + 10} -7V7`, stroke: INK, 'stroke-width': 1, fill: 'none' }, g);
  el('circle', { cx: PULLEY_R + 10, cy: -4, r: 1.2, fill: INK }, g);
  el('circle', { cx: PULLEY_R + 10, cy: 4, r: 1.2, fill: INK }, g);
  el('circle', { cx: 0, cy: 0, r: PULLEY_R, fill: 'none', stroke: INK, 'stroke-width': 1.1 }, g);
  el('circle', { cx: 0, cy: 0, r: PULLEY_R - 2.6, fill: 'none', stroke: INK, 'stroke-width': 0.45 }, g);
  el('circle', { cx: 0, cy: 0, r: 1.8, fill: INK }, g);
  // Shade on the side away from the light (upper left), as in the drawings.
  el('path', { d: 'M2 7.5l3 -3M4 8l3.5 -3.5M1 6l2 -2M6 6.5l2.2 -2.2M7.5 3.8l1 -1', stroke: INK, 'stroke-width': 0.5, fill: 'none' }, g);
  return g;
}

function parts(parent: SVGSVGElement): Parts {
  const g = el('g', {}, parent);
  return {
    g,
    strands: el('path', { fill: 'none', stroke: INK, 'stroke-width': 0.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g),
    twist: el('path', { fill: 'none', stroke: INK, 'stroke-width': 0.55, 'stroke-linecap': 'round', opacity: 0.8 }, g),
    pulleys: [pulley(g), pulley(g)],
    note: el('text', { 'font-family': 'IM Fell English', 'font-style': 'italic', 'font-size': 12, fill: INK, 'fill-opacity': 0.6, opacity: 0 }, g),
  };
}

/**
 * The long sheet's cord (lib/notebook/cord.ts): one hand-drawn rope down the right margin,
 * tied from each notebook drawing to the next, drawn down as far as the reader has scrolled.
 * It lies on the paper under every page's content (fixed, below the content's stacking
 * level), and only where the drawings themselves are shown (md and up).
 */
export default function SheetThread() {
  const ref = useRef<SVGSVGElement>(null);
  const { pathname } = useLocation();
  const reduced = usePrefersReducedMotion();
  const admin = pathname.startsWith('/admin');

  useEffect(() => {
    const svg = ref.current;
    if (admin || !svg) return;
    const pool: Parts[] = [];
    let frame: number | null = null;
    let until = 0;

    const update = () => {
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      svg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
      const lane = laneX(vw);
      const readY = reduced ? Number.POSITIVE_INFINITY : vh * 0.78;
      const links = linksOnPage();
      while (pool.length < links.length) pool.push(parts(svg));
      pool.forEach((p, i) => {
        const link = links[i];
        const a = link && portOf(link.a, 'out');
        const b = link && portOf(link.b, 'in');
        // Off screen, or the cord's start not drawn yet: nothing to show.
        if (!a || !b || (a.y > vh && b.y > vh) || (a.y < 0 && b.y < 0 && Math.max(a.y, b.y) < -40)) {
          p.g.setAttribute('display', 'none');
          return;
        }
        p.g.removeAttribute('display');
        p.g.setAttribute('opacity', range(drawnOf(link.a, reduced), 0.35, 0.85).toFixed(3));
        const { pts, turns, last } = cordRoute(a, b, lane);
        const s = lengths(pts);
        // The stretch into the eye waits for the drawing it ties to: no cord tied to nothing.
        const tied = s[last] + (s[s.length - 1] - s[last]) * range(drawnOf(link.b, reduced), 0.05, 0.6);
        const upTo = Math.min(revealed(pts, s, readY), tied);
        const rope = ropePaths(pts, s, upTo, i * 1.7 + 0.4);
        p.strands.setAttribute('d', rope.strands);
        p.twist.setAttribute('d', rope.twist);
        p.pulleys.forEach((pg, k) => {
          const t = turns[k];
          if (!t) return pg.setAttribute('opacity', '0');
          pg.setAttribute('transform', `translate(${(t.x + PULLEY_R).toFixed(1)},${t.y.toFixed(1)})`);
          pg.setAttribute('opacity', String(t.y <= readY ? 0.9 : 0));
        });
        // The note rides the lane between the two guide pulleys, where there is room for it.
        if (turns.length === 2 && turns[1].y - turns[0].y > 320) {
          const y = (turns[0].y + turns[1].y) / 2 - 90;
          p.note.textContent = `${NOTES.cord} · ${STAGE_NAME[link.a.dataset.notebookStage as keyof typeof STAGE_NAME]} — ${STAGE_NAME[link.b.dataset.notebookStage as keyof typeof STAGE_NAME]}`;
          p.note.setAttribute('transform', `translate(${(lane + 8).toFixed(1)},${y.toFixed(1)}) rotate(90)`);
          p.note.setAttribute('opacity', String(clamp((readY - y - 40) / 120)));
        } else {
          p.note.setAttribute('opacity', '0');
        }
      });
    };

    // Scrolling moves the cord; pinned stages and loading content can move the drawings after
    // the last scroll event, so keep measuring for a moment after each one.
    const tick = (now: number) => {
      frame = null;
      update();
      if (now < until) frame = requestAnimationFrame(tick);
    };
    const kick = () => {
      until = performance.now() + 900;
      if (frame === null) frame = requestAnimationFrame(tick);
    };
    kick();
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(kick);
    ro?.observe(document.body);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', kick);
      ro?.disconnect();
      svg.replaceChildren();
    };
  }, [admin, pathname, reduced]);

  if (admin) return null;
  return <svg ref={ref} aria-hidden="true" focusable="false" data-sheet-thread className="pointer-events-none fixed inset-0 -z-10 h-full w-full max-md:hidden" />;
}
