import { describe, expect, it } from 'vitest';
import { drawStage, STAGE_SIZE, type Stage } from '@/lib/notebook/stages';
import css from '@/globals.css?raw';

const NS = 'http://www.w3.org/2000/svg';
const svg = () => document.createElementNS(NS, 'svg') as SVGSVGElement;

describe('drawStage', () => {
  it.each<Stage>(['exp', 'work', 'stack', 'contact', 'footer'])('draws %s the same way every time', (stage) => {
    const a = svg();
    const b = svg();
    drawStage(a, stage);
    drawStage(b, stage);
    expect(a.innerHTML.length).toBeGreaterThan(500);
    expect(a.innerHTML).toBe(b.innerHTML);
    expect(a.getAttribute('viewBox')).toBe(`0 0 ${STAGE_SIZE[stage].w} ${STAGE_SIZE[stage].h}`);
  });

  it('keeps defs ids unique per stage so several drawings share a page', () => {
    const a = svg();
    const b = svg();
    drawStage(a, 'stack');
    drawStage(b, 'footer');
    const ids = (s: SVGSVGElement) => Array.from(s.querySelectorAll('[id]'), (e) => e.id);
    expect(ids(a).filter((id) => ids(b).includes(id))).toEqual([]);
  });

  it('writes the footer notes in Italian', () => {
    const s = svg();
    drawStage(s, 'footer');
    expect(s.textContent).toContain('pondo che move ogni cosa');
    expect(s.textContent).toContain('f. 7 r.');
  });

  // The footer is on every public page and is built before first paint: hatching must only
  // cover the shapes it shades, not the whole rotated bounding circle of their gear.
  it.each<[Stage, number]>([['stack', 450_000], ['contact', 700_000], ['footer', 1_000_000]])('keeps the %s drawing under %i characters of markup', (stage, budget) => {
    const s = svg();
    drawStage(s, stage);
    expect(s.innerHTML.length).toBeLessThan(budget);
  });

  it('marks strokes for the draw-in', () => {
    const s = svg();
    drawStage(s, 'stack');
    expect(s.querySelectorAll('.ln').length).toBeGreaterThan(10);
    expect(s.querySelector('.ln')).toHaveAttribute('pathLength', '1');
  });
});

describe('notebook drawing styles', () => {
  // Strokes carry their own opacity attribute (the sanguine wash is ~0.25); a CSS `opacity`
  // on `.ln` would override it and paint the wash at full strength.
  it('never sets a CSS opacity on stroke paths, in any motion mode', () => {
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    const offending = rules.filter(([, selector, body]) =>
      selector.split(',').some((s) => /\.notebook-art\b[^,]*\.ln\b/.test(s)) && /(^|;|\s)opacity\s*:/.test(body));
    expect(offending.map(([, selector]) => selector.trim())).toEqual([]);
  });
});
