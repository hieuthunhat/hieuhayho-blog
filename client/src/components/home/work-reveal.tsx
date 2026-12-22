import { useEffect, useMemo, useRef, useState } from 'react';
import { defaultIntro } from '@/content/default-intro';
import { experience, slideLetterNames } from '@/content/experience';
import { seedProjects } from '@/content/seed-projects';
import { clamp, ease, lerp, range, usePrefersReducedMotion, useScrollProgress } from '@/lib/scroll-stage';
import type { IntroSlide, Project } from '@/lib/types';
import { useIntro } from '@/lib/use-intro';
import { useProjects } from '@/lib/use-projects';
import NotebookArt from './notebook-art';
import WorkPrints, { PRINT_TILTS, type PrintItem } from './work-prints';
import { WORK_ASPECT, WORK_STROKES, workSlice } from '@/lib/notebook/work-word';
import { drawInk, drawQuill, inkSegments, IRON_GALL } from '@/lib/notebook/pen-ink';
import { capFirst } from '@/lib/cap-first';

/**
 * The photos pinned beside "work.": the About photo carried down (first), then the work
 * projects, then the intro slides (newest first); no repeats, at most four, none missing.
 */
export function printImages(carried: string | null, projects: Project[], slides: IntroSlide[]): PrintItem[] {
  const work = projects.filter((project) => project.kind === 'work');
  const describe = (src: string, isCarried: boolean): PrintItem => {
    const index = work.findIndex((project) => project.image === src);
    if (index >= 0) {
      const name = work[index].name;
      return { src, alt: name, label: `${String(index + 1).padStart(2, '0')} · ${name}`, carried: isCarried };
    }
    const slide = slides.find((item) => item.image === src);
    const name = slide ? slideLetterNames[slide.label] ?? capFirst(slide.label) : 'About';
    return { src, alt: name, label: `— · ${name}`, carried: isCarried };
  };
  const seen = new Set<string>();
  const out: PrintItem[] = [];
  const add = (src: string | null | undefined, isCarried = false) => {
    if (!src || seen.has(src) || out.length >= 4) return;
    seen.add(src);
    out.push(describe(src, isCarried));
  };
  add(carried, true);
  work.forEach((project) => add(project.image));
  [...slides].reverse().forEach((slide) => add(slide.image));
  return out;
}

type Rect = { x: number; y: number; w: number; h: number };

/**
 * A drawing never sits under text: the rows keep their left edge (the shrunk word lines up with it)
 * and end short of the exp drawing. Rows end at (W + 1050) / 2, the drawing starts near W - 445, so
 * the rows give up (W + 1050) / 2 - (W - 460) = 985 - W / 2 on the right (1000px - 50vw with the scrollbar).
 */
const EXP_ART_ROOM = 'xl:pr-[max(0px,calc(1000px-50vw))]';

/*
 * The timeline, as fractions of the section's scroll (spec 2026-12-19-work-prints-and-page-drawings).
 * The About photo flies down while the section arrives and lands as the first print; the quill
 * comes in, writes "work." while the other prints are pinned one by one, then leaves; the word
 * shrinks to the top left as the prints lift away; the experience rows and their drawing follow.
 */
const T = {
  carry: [0, 0.06],
  quillIn: [0.04, 0.08],
  write: [0.06, 0.3],
  quillOut: [0.3, 0.36],
  shrink: [0.3, 0.52],
  liftAway: [0.3, 0.44],
  expArt: 0.44,
  /** The seam drawing (stages.ts `seam`) fades as the quill comes in and the prints drop. */
  seamOut: [0.03, 0.1],
} as const;
/** When print `index` drops onto the page (the carried photo is already there). */
const dropWindow = (index: number): [number, number] => [0.08 + index * 0.05, 0.14 + index * 0.05];

/** Where the word and the prints sit on a stage of this size. Prints never overlap the word box. */
export function stageLayout(width: number, height: number, count: number): { box: Rect; prints: Rect[]; mobile: boolean } {
  const mobile = width < 720;
  const bw = mobile ? width - 48 : Math.min(width * 0.5, 620, height * 0.55 * WORK_ASPECT);
  const bh = bw / WORK_ASPECT;
  const box = { x: (width - bw) / 2, y: (height - bh) / 2, w: bw, h: bh };
  const prints: Rect[] = [];
  const gap = 16;
  if (mobile) {
    // Two above the word, two below. On a wide but short stage the word is tall, so the prints
    // shrink to fit what is left above it, wax seal (20px above the print) included; then centre.
    const pw = Math.min((width - 48 - gap) / 2, ((height - bh) / 2 - 24 - 20 - 34) / 0.75);
    const ph = pw * 0.75 + 34;
    const x0 = (width - 2 * pw - gap) / 2;
    for (let i = 0; i < count; i++) {
      const col = i % 2, row = i < 2 ? -1 : 1;
      prints.push({ x: x0 + col * (pw + gap), y: row < 0 ? box.y - ph - 24 : box.y + bh + 24, w: pw, h: ph });
    }
  } else {
    // Two in the column left of the word, two right of it, around its middle. From xl the
    // section index is fixed at the left edge (section-index.tsx, ~24–140px): stay clear of it.
    const left = width >= 1280 ? 160 : 24;
    const room = box.x - 24 - left - 12;
    const pw = Math.max(110, Math.min(240, room));
    const ph = pw * 0.75 + 34;
    const cy = box.y + bh / 2;
    for (let i = 0; i < count; i++) {
      const right = i % 2 === 1, low = i >= 2;
      const x = right ? box.x + bw + 24 + (low ? 12 : 0) : box.x - 24 - pw - (low ? 12 : 0);
      prints.push({ x, y: low ? cy + 14 : cy - ph - 14, w: pw, h: ph });
    }
  }
  return { box, prints, mobile };
}

/**
 * The prints on the stage that are showing, and which of them is the carried About photo
 * (-1 if none). A print whose picture failed is hidden: it takes no spot, and the About photo
 * does not fly to it.
 */
export function stagePrints(stage: ParentNode): { prints: HTMLElement[]; carriedIndex: number } {
  const prints = [...stage.querySelectorAll<HTMLElement>('[data-print]')].filter((print) => !print.hidden);
  return { prints, carriedIndex: prints.findIndex((print) => print.dataset.carried !== undefined) };
}

/** "work." written out in full, for the static view: the same pen, as svg. */
function StaticWord(): JSX.Element {
  const w = WORK_ASPECT * 100;
  const segments = inkSegments(WORK_STROKES, { x: 0, y: 0, w, h: 100 });
  return (
    <svg data-work-word aria-hidden="true" viewBox={`0 0 ${w} 100`} className="mb-2 block h-auto w-[min(100%,420px)]">
      <g stroke={IRON_GALL} strokeLinecap="round" fill="none">
        {segments.map(({ x1, y1, x2, y2, width }, i) => <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={width} />)}
      </g>
    </svg>
  );
}

export default function WorkReveal(): JSX.Element {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  // 100svh in px: the window's height with the browser bars shown, steady while they slide.
  const svhRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const carryRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);
  const progress = useScrollProgress(sectionRef);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const reduced = usePrefersReducedMotion();
  const projects = useProjects() ?? seedProjects;
  const slides = (useIntro() ?? defaultIntro).slides;
  const [canvasAvailable, setCanvasAvailable] = useState(true);
  const staticView = reduced || !canvasAvailable;
  const redrawRef = useRef<(() => void) | null>(null);
  // The About photo that is flying down, if any (read from the About card each frame).
  const [carried, setCarried] = useState<string | null>(null);
  const items = useMemo(() => printImages(staticView ? null : carried, projects, slides), [staticView, carried, projects, slides]);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => { redrawRef.current?.(); }, [progress, items]);

  useEffect(() => {
    if (reduced || !canvasAvailable) return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const section = sectionRef.current;
    const overlay = carryRef.current;
    const rows = rowsRef.current;
    if (!canvas || !stage || !section || !overlay || !rows) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) { setCanvasAvailable(false); return; }

    let disposed = false;
    let frame: number | null = null;
    let hiddenSource: HTMLElement | null = null;
    let originalVisibility = '';
    const restoreSource = () => {
      if (hiddenSource) hiddenSource.style.visibility = originalVisibility;
      hiddenSource = null;
    };

    function draw() {
      frame = null;
      if (disposed || !ctx || !canvas || !stage || !section || !overlay || !rows) return;
      const sr = stage.getBoundingClientRect();
      const width = sr.width;
      const height = sr.height;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const p = progressRef.current;
      const { prints, carriedIndex } = stagePrints(stage);
      // On short screens the stage (680px minimum) runs past the bottom of the window:
      // lay the word and prints out in the part that shows. That part is measured against the
      // small viewport (100svh), not innerHeight, which on a phone grows and shrinks by ~80px as
      // the address bar hides and shows, and would make the whole stage jump.
      const small = svhRef.current?.offsetHeight || window.innerHeight;
      const visible = Math.min(height, small - (parseFloat(getComputedStyle(stage).top) || 0));
      const { box, prints: spots, mobile } = stageLayout(width, visible, prints.length);

      // The word's way to the top left, as before: it lines up with the experience rows.
      const endScale = mobile ? (width - 32) / box.w * 0.62 : Math.min(0.42, 440 / box.w);
      const endX = mobile ? 16 : Math.max(24, (width - Math.min(1050, width - 48)) / 2);
      const endY = height * (mobile ? 0.11 : 0.12);
      const move = ease(range(p, ...T.shrink));
      const scale = lerp(1, endScale, move);
      const ox = lerp(0, endX - box.x * endScale, move);
      const rowsTop = endY + box.h * endScale + (mobile ? 22 : 34);
      // The rows can still run past the visible part of the pinned stage. Once they are in,
      // glide word and rows up together.
      const overflow = Math.max(0, rowsTop + rows.offsetHeight + 24 - visible);
      const shift = overflow * ease(range(p, 0.64, 0.92));
      const oy = lerp(0, endY - box.y * endScale, move) - shift;

      // The About photo: hidden on its card while its copy flies down to become print 1.
      const arrival = clamp(1 - section.getBoundingClientRect().top / window.innerHeight);
      const source = document.querySelector<HTMLElement>('[data-carry-source]');
      const carriedSrc = source?.dataset.carrySrc || null;
      if (carriedSrc !== itemsRef.current.find((item) => item.carried)?.src && (carriedSrc || itemsRef.current.some((item) => item.carried))) {
        setCarried(carriedSrc);
      }
      const dissolve = range(p, ...T.carry);
      const landing = carriedIndex >= 0 ? spots[carriedIndex] : undefined;
      if (hiddenSource !== source || arrival === 0 || !carriedSrc || !landing) restoreSource();
      if (source && carriedSrc && landing && arrival > 0 && !hiddenSource) {
        hiddenSource = source;
        originalVisibility = source.style.visibility;
        source.style.visibility = 'hidden';
      }
      overlay.style.opacity = source && carriedSrc && landing && arrival > 0 ? String(1 - dissolve) : '0';
      if (source && carriedSrc && landing && arrival > 0 && dissolve < 1) {
        const from = source.getBoundingClientRect();
        const t = ease(arrival);
        // The photo inside the print: its paper border is 8px, its caption below.
        const to = { x: landing.x + 8, y: landing.y + 8, w: landing.w - 16, h: (landing.w - 16) * 0.75 };
        // Moved by transform from the top left corner, so its place in the layout never changes;
        // the size stays width and height, as a scale would stretch the photo between the two shapes.
        const x = lerp(from.left, to.x + sr.left, t);
        const y = lerp(from.top, to.y + sr.top, t) + Math.sin(arrival * Math.PI) * 40;
        Object.assign(overlay.style, {
          transform: `translate(${x}px, ${y}px)`,
          width: `${lerp(from.width, to.w, t)}px`, height: `${lerp(from.height, to.h, t)}px`,
          borderRadius: `${lerp(0, 2, t)}px`, backgroundImage: `url(${JSON.stringify(carriedSrc)})`,
        });
      }

      // The prints: dropped in one by one, sealed, then lifted away as the word shrinks.
      const lift = ease(range(p, ...T.liftAway));
      prints.forEach((print, index) => {
        const spot = spots[index];
        const seal = print.querySelector<HTMLElement>('[data-seal]');
        if (!spot) return;
        const isCarried = index === carriedIndex;
        const [a, b] = isCarried ? [T.carry[0], T.carry[1]] : dropWindow(index);
        const drop = isCarried ? (arrival >= 1 ? dissolve : 0) : ease(range(p, a, b));
        const pressAt = isCarried ? [0.04, 0.08] as const : [b - 0.02, b] as const;
        const press = range(p, ...pressAt);
        const tilt = PRINT_TILTS[index % PRINT_TILTS.length];
        const y = spot.y - (1 - drop) * 24 - lift * 40;
        print.style.width = `${spot.w}px`;
        print.style.transform = `translate(${spot.x}px, ${y}px) rotate(${tilt * drop}deg)`;
        print.style.opacity = String(drop * (1 - lift));
        if (seal) {
          seal.style.opacity = String(press);
          seal.style.scale = String(lerp(1.3, 1, ease(press)));
        }
      });

      // The word, as far as the quill has written it.
      const write = range(p, ...T.write);
      const strokes = workSlice(write);
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);
      drawInk(ctx, strokes, box);
      ctx.restore();

      // The quill: in from the right, on the nib while it writes, then away to the right.
      const inT = ease(range(p, ...T.quillIn));
      const outT = ease(range(p, ...T.quillOut));
      if (inT > 0 && outT < 1) {
        const nib = strokes.at(-1)?.at(-1) ?? workSlice(0.001)[0]?.[0] ?? [0, 0];
        const nx = ox + (box.x + nib[0] * box.w) * scale;
        const ny = oy + (box.y + nib[1] * box.h) * scale;
        const len = box.w * 0.42;
        const away = { x: width + len * 0.2, y: box.y - len * 0.4 };
        const qx = lerp(lerp(away.x, nx, inT), away.x, outT);
        const qy = lerp(lerp(away.y, ny, inT), away.y, outT) - (write >= 1 ? box.h * 0.04 : 0);
        drawQuill(ctx, qx, qy, -0.75, len);
      }

      // A transform, not `top`: the rows move every scroll frame, and top would lay them out again.
      rows.style.transform = `translateY(${rowsTop - shift}px)`;
      rows.querySelectorAll<HTMLElement>('[data-experience-row]').forEach((row, index) => {
        const reveal = ease(range(p, 0.46 + index * 0.05, 0.58 + index * 0.05));
        row.style.opacity = String(reveal);
        row.style.transform = `translateY(${(1 - reveal) * 28}px)`;
      });
    }
    function schedule() {
      if (!disposed && frame === null) frame = requestAnimationFrame(draw);
    }
    redrawRef.current = schedule;
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      disposed = true;
      redrawRef.current = null;
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      restoreSource();
      overlay.style.opacity = '0';
      rows.style.transform = '';
      rows.querySelectorAll<HTMLElement>('[data-experience-row]').forEach((row) => {
        row.style.opacity = '';
        row.style.transform = '';
      });
    };
  }, [reduced, canvasAvailable]);

  const seamFade = 1 - range(progress, ...T.seamOut);
  return (
    <section id="work" ref={sectionRef} aria-labelledby="work-heading" className="relative text-foreground" style={staticView ? undefined : { height: '300svh' }}>
      {!staticView && <div ref={svhRef} data-svh aria-hidden="true" className="pointer-events-none invisible absolute left-0 top-0 h-svh w-0" />}
      <div ref={stageRef} className={staticView ? 'relative isolate px-4 py-16 sm:px-6' : 'sticky top-[var(--nav-h,4rem)] h-[calc(100svh-var(--nav-h,4rem))] min-h-[680px] overflow-hidden'}>
        {staticView ? (
          <div className="mx-auto max-w-[1050px]">
            <h2 id="work-heading" className="sr-only">Work.</h2>
            <StaticWord />
          </div>
        ) : (
          <h2 id="work-heading" className="sr-only">Work.</h2>
        )}
        {/* First construction lines of gear a: the notebook journey begins here. */}
        {/* Static stage: its own stacking context, the drawing below the rows. Animated stage: the rows are positioned and come later, so they already paint on top. */}
        {/* The drawing fills the stage's right ~445px; at xl the rows stop short of it (EXP_ART_ROOM), below xl it hides. */}
        {/* Animated, it waits for the prints (which stand where it does) to lift away, then draws with the scroll as the rows come in. */}
        <NotebookArt stage="exp" progress={staticView ? undefined : range(progress, T.expArt, 0.84)} className={`absolute top-1/2 right-0 w-[min(100%,1200px)] -translate-y-1/2 opacity-80 max-xl:hidden ${staticView ? '-z-10' : ''}`} />
        {/* The seam between the two sheets (owner review, second round): drawn while the section
            arrives, it fills the paper the About photo is carried across, then gives way to the
            quill. It starts below the About drawing's last band, which runs onto this page
            (greeting.tsx: the pinned About stage clips only sideways), and fits what is left. */}
        {!staticView && (
          <div aria-hidden="true" data-seam className="pointer-events-none absolute inset-x-0 bottom-0 top-[max(0px,calc(540px-50svh))] max-md:hidden"
            style={{ opacity: seamFade, visibility: seamFade > 0 ? 'visible' : 'hidden' }}>
            <NotebookArt stage="seam" scrub className="block h-full w-full" />
          </div>
        )}
        {staticView && <WorkPrints items={items} layout="static" />}
        {!staticView && <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />}
        {!staticView && <WorkPrints items={items} layout="stage" />}
        {!staticView && <div ref={carryRef} data-work-carry aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-50 bg-primary bg-cover bg-center opacity-0" />}
        <div ref={rowsRef} className={`${staticView ? 'mx-auto max-w-[1050px]' : 'absolute inset-x-4 top-0 sm:inset-x-6 mx-auto max-w-[1050px]'} ${EXP_ART_ROOM}`}>
          <h3 data-experience-row className="mb-6 flex items-center gap-2 text-sm text-muted-foreground"><span className="size-2 bg-sanguine" aria-hidden="true" />03 — Experience</h3>
          <ol>
            {experience.map((row) => (
              <li key={row.org} data-experience-row className="grid gap-2 border-t border-border py-5 md:grid-cols-[130px_1fr_180px] md:gap-5">
                <span className="text-sm text-sanguine">{row.years}</span>
                <div>
                  <p><strong className="text-lg font-semibold sm:text-[22px]">{row.role}</strong>{' '}<span className="text-muted-foreground md:ml-2">{row.org}</span></p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{row.line}</p>
                  {row.points && (
                    <ul aria-label={`${row.role} at ${row.org}`} className="mt-2 list-disc space-y-1 pl-4 text-sm leading-relaxed text-muted-foreground marker:text-primary">
                      {row.points.map((point) => <li key={point}>{point}</li>)}
                    </ul>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground md:text-right">{row.tags.map(capFirst).join(' · ')}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
