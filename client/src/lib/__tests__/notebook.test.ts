import { describe, expect, it } from 'vitest';
import { drawStage, STAGE_SIZE, type Stage } from '@/lib/notebook/stages';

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

  it('marks strokes for the draw-in', () => {
    const s = svg();
    drawStage(s, 'stack');
    expect(s.querySelectorAll('.ln').length).toBeGreaterThan(10);
    expect(s.querySelector('.ln')).toHaveAttribute('pathLength', '1');
  });
});
