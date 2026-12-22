import { describe, expect, it } from 'vitest';
import { ABOUT_SLOT, drawStage, STAGE_SIZE, type Stage } from '@/lib/notebook/stages';
import css from '@/globals.css?raw';

const NS = 'http://www.w3.org/2000/svg';
const svg = () => document.createElementNS(NS, 'svg') as SVGSVGElement;

describe('drawStage', () => {
  it('has the home journey stages, then one drawing for each other page', () => {
    expect(Object.keys(STAGE_SIZE)).toEqual(['about', 'seam', 'exp', 'work', 'cart', 'fortress', 'stack', 'sheet', 'quill', 'quillRest', 'compass', 'labyrinth']);
  });

  it('frames the About card: the studies lie around the card slot, centred on the drawing', () => {
    expect(ABOUT_SLOT.x * 2 + ABOUT_SLOT.w).toBe(STAGE_SIZE.about.w);
    expect(ABOUT_SLOT.y * 2 + ABOUT_SLOT.h).toBe(STAGE_SIZE.about.h);
    const a = svg();
    drawStage(a, 'about');
    expect(a.querySelectorAll('.ln').length).toBeGreaterThan(40);
    expect([...a.querySelectorAll('text')].map((t) => t.textContent).join(' ')).toMatch(/Macchina da calcolo.*Proporzione del puntatore.*Albero binario.*Il topo/s);
  });

  it('keeps the machine and the tree inside a laptop screen: nothing solid past the right edge it shows', () => {
    // The drawing is centred on the 1050px card at 1650px wide, so a 1366px window (scrollbar
    // included) shows it up to x ≈ 1500, a 1440px one up to x ≈ 1538.
    const a = svg();
    drawStage(a, 'about');
    const placed = (label: RegExp) => {
      const g = [...a.querySelectorAll('g[transform^="translate("]')].find((el) => label.test(el.textContent ?? ''));
      const m = /translate\(([-\d.]+),[-\d.]+\).*scale\(([-\d.]+)\)/.exec(g?.getAttribute('transform') ?? '');
      return { x: Number(m?.[1]), k: Number(m?.[2]) };
    };
    const laptop = placed(/Macchina da calcolo/);
    const tree = placed(/Albero binario/);
    // The deck's far corner reaches 346 to the right of the laptop's origin, its shadow 392; the tree's leaves 160.
    expect(laptop.x + 392 * laptop.k).toBeLessThanOrEqual(1500);
    expect(tree.x + 160 * tree.k).toBeLessThanOrEqual(1500);
  });

  it('draws the seam between About and Experience: the sheets sewn, the hoist, the picture in flight', () => {
    const a = svg();
    const ports = drawStage(a, 'seam');
    // The margin's cord runs past it, from the About pulley to the astrolabe.
    expect(ports).toEqual({});
    expect(a.querySelectorAll('.ln').length).toBeGreaterThan(150);
    for (const note of ['Cucitura', 'La capra', 'La taglia', 'Il quadro calato', 'Moto del quadro']) expect(a.textContent).toContain(note);
    expect(a.innerHTML.length).toBeLessThan(600_000);
  });

  it.each<[Stage, number, number]>([['quill', 560, 420], ['quillRest', 600, 160], ['compass', 520, 560], ['labyrinth', 600, 600]])('draws the page drawing %s at %ix%i', (stage, w, h) => {
    expect(STAGE_SIZE[stage]).toEqual({ w, h });
    const a = svg();
    drawStage(a, stage);
    expect(a.querySelectorAll('.ln').length).toBeGreaterThan(5);
    expect(a.querySelectorAll('text').length).toBeGreaterThan(0);
  });

  it('seals the contact letter with sanguine wax and marks the dead end on the labyrinth', () => {
    const letter = svg();
    drawStage(letter, 'compass');
    expect(letter.querySelector('[data-wax]')).not.toBeNull();
    const maze = svg();
    drawStage(maze, 'labyrinth');
    expect(maze.querySelector('[data-dead-end]')).not.toBeNull();
  });

  it.each<Stage>(['about', 'seam', 'exp', 'work', 'cart', 'fortress', 'stack', 'sheet', 'quill', 'quillRest', 'compass', 'labyrinth'])('draws %s the same way every time', (stage) => {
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
    drawStage(b, 'sheet');
    const ids = (s: SVGSVGElement) => Array.from(s.querySelectorAll('[id]'), (e) => e.id);
    expect(ids(a).filter((id) => ids(b).includes(id))).toEqual([]);
  });

  it('writes the footer notes in Italian on the contact sheet', () => {
    const s = svg();
    drawStage(s, 'sheet');
    expect(s.textContent).toContain('Pondo che move ogni cosa');
    expect(s.textContent).toContain('F. 7 r.');
  });

  // The sheet is on every public page and is built before first paint: hatching must only
  // cover the shapes it shades, not the whole rotated bounding circle of their gear.
  it.each<[Stage, number]>([['stack', 450_000], ['sheet', 500_000]])('keeps the %s drawing under %i characters of markup', (stage, budget) => {
    const s = svg();
    drawStage(s, stage);
    expect(s.innerHTML.length).toBeLessThan(budget);
  });

  it('draws the sheet as a 560×700 column drawing with no paper of its own', () => {
    expect(STAGE_SIZE.sheet).toEqual({ w: 560, h: 700 });
    const s = svg();
    drawStage(s, 'sheet');
    // The sheet's parchment is CSS: a paper rect would show the svg's edge in its column.
    expect(s.querySelector(':scope > rect')).toBeNull();
    // @ts-expect-error the whole-page footer drawing is gone; the sheet replaces it.
    expect(() => drawStage(svg(), 'footer')).toThrow();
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
