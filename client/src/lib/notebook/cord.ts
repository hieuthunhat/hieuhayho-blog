/*
 * The long sheet's cord (owner review, 2026-12-20: "one long sheet of paper; the further down
 * it is drawn, the more everything is linked"). One cord runs down the right margin of every
 * public page. It leaves each notebook drawing from the pulley of its `out` port, rides the
 * margin, and ties on to the next drawing's `in` eye (lib/notebook/stages.ts). The geometry
 * lives here, pure, in screen pixels; components/layout/sheet-thread.tsx draws it.
 */

export type Pt = { x: number; y: number };

/** How far below a port the cord curves before reaching the margin, and above the next one. */
export const BEND = 150;

/**
 * The margin lane's x for a viewport `vw` wide: in the gutter right of the page column
 * (max-w-7xl, 1280px, with 32px padding), never closer than 14px to the edge.
 */
export function laneX(vw: number): number {
  const gutter = Math.max(32, (vw - 1280) / 2 + 32);
  return vw - Math.max(14, gutter * 0.45);
}

function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, step: number, out: Pt[]) {
  const len = Math.hypot(p1.x - p0.x, p1.y - p0.y) + Math.hypot(p2.x - p1.x, p2.y - p1.y) + Math.hypot(p3.x - p2.x, p3.y - p2.y);
  const n = Math.max(2, Math.ceil(len / step));
  for (let i = out.length ? 1 : 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push({
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    });
  }
}

function line(a: Pt, b: Pt, step: number, out: Pt[]) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step));
  for (let i = 1; i <= n; i++) out.push({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n });
}

/**
 * The cord's centre line from `a` (an out port) to `b` (the next in port): down out of the
 * pulley, across to the margin lane, down the lane, and in to the eye from above. `turns` are
 * where it joins and leaves the lane (a guide pulley sits at each); `last` is the index where
 * its final stretch, the one into the eye, begins. Points about `step` apart.
 */
export function cordRoute(a: Pt, b: Pt, lane: number, step = 6): { pts: Pt[]; turns: Pt[]; last: number } {
  const pts: Pt[] = [];
  if (b.y - a.y > 2 * BEND) {
    const p1 = { x: lane, y: a.y + BEND };
    const p2 = { x: lane, y: b.y - BEND };
    // Out to the lane close under the pulley, before any content beside the drawing begins.
    cubic(a, { x: a.x, y: a.y + 22 }, { x: lane, y: a.y + 26 }, p1, step, pts);
    line(p1, p2, step, pts);
    const last = pts.length - 1;
    cubic(p2, { x: lane, y: b.y - 70 }, { x: b.x, y: b.y - 60 }, b, step, pts);
    return { pts, turns: [p1, p2], last };
  }
  // Drawings close together: one curve, bellied out toward the margin.
  const dy = Math.max(40, b.y - a.y);
  cubic(a, { x: Math.max(a.x, lane), y: a.y + dy * 0.45 }, { x: Math.max(b.x, lane), y: b.y - dy * 0.45 }, b, step, pts);
  return { pts, turns: [], last: Math.floor(pts.length / 2) };
}

/** Cumulative length at each point. */
export function lengths(pts: Pt[]): number[] {
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return s;
}

/**
 * How much of the cord is drawn: everything above the reading line `readY`. The pen has
 * come down the page as far as the reader has, and no further.
 */
export function revealed(pts: Pt[], s: number[], readY: number): number {
  for (let i = 0; i < pts.length; i++) {
    if (pts[i].y > readY) {
      if (i === 0) return 0;
      const a = pts[i - 1];
      const b = pts[i];
      const t = (readY - a.y) / (b.y - a.y || 1);
      return s[i - 1] + (s[i] - s[i - 1]) * Math.min(1, Math.max(0, t));
    }
  }
  return s[s.length - 1] ?? 0;
}

/**
 * The cord drawn as rope up to length `upTo`: two wobbling strands and the twist between
 * them. Deterministic for a given `seed`, so it does not shimmer while the page scrolls.
 */
export function ropePaths(pts: Pt[], s: number[], upTo: number, seed: number): { strands: string; twist: string } {
  let left = '';
  let right = '';
  let twist = '';
  const at = (i: number, t: number): Pt => ({ x: pts[i].x + (pts[i + 1].x - pts[i].x) * t, y: pts[i].y + (pts[i + 1].y - pts[i].y) * t });
  const offset = (len: number) => 0.9 * Math.sin(len / 41 + seed) + 0.5 * Math.sin(len / 13 + seed * 2);
  let nextTwist = 4;
  for (let i = 0; i < pts.length - 1 && s[i] < upTo; i++) {
    const segLen = s[i + 1] - s[i] || 1;
    const nx = -(pts[i + 1].y - pts[i].y) / segLen;
    const ny = (pts[i + 1].x - pts[i].x) / segLen;
    const end = Math.min(1, (upTo - s[i]) / segLen);
    for (const t of i === 0 ? [0, end] : [end]) {
      const p = at(i, t);
      const w = offset(s[i] + segLen * t);
      const cmd = left ? 'L' : 'M';
      left += `${cmd}${(p.x + nx * (1.7 + w)).toFixed(1)} ${(p.y + ny * (1.7 + w)).toFixed(1)}`;
      right += `${cmd}${(p.x - nx * (1.7 - w)).toFixed(1)} ${(p.y - ny * (1.7 - w)).toFixed(1)}`;
    }
    while (nextTwist < s[i] + segLen * end) {
      const t = (nextTwist - s[i]) / segLen;
      const p = at(i, t);
      const w = offset(nextTwist);
      const dx = (pts[i + 1].x - pts[i].x) / segLen;
      const dy = (pts[i + 1].y - pts[i].y) / segLen;
      twist += `M${(p.x + nx * (1.7 + w) - dx * 1.6).toFixed(1)} ${(p.y + ny * (1.7 + w) - dy * 1.6).toFixed(1)}L${(p.x - nx * (1.7 - w) + dx * 1.6).toFixed(1)} ${(p.y - ny * (1.7 - w) + dy * 1.6).toFixed(1)}`;
      nextTwist += 6.5;
    }
  }
  return { strands: left + right, twist };
}
