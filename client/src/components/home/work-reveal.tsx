import { useEffect, useRef, useState } from 'react';
import { defaultIntro } from '@/content/default-intro';
import { experience, slideLetterNames } from '@/content/experience';
import { seedProjects } from '@/content/seed-projects';
import { clamp, ease, lerp, range, usePrefersReducedMotion, useScrollProgress } from '@/lib/scroll-stage';
import type { IntroSlide, Project } from '@/lib/types';
import { useIntro } from '@/lib/use-intro';
import { useProjects } from '@/lib/use-projects';
import NotebookArt from './notebook-art';
import { capFirst } from '@/lib/cap-first';

export function letterImages(carried: string | null, projects: Project[], slides: IntroSlide[]): (string | null)[] {
  const seen = new Set(carried ? [carried] : []);
  const candidates = [
    ...projects.filter((project) => project.kind === 'work').map((project) => project.image),
    ...[...slides].reverse().map((slide) => slide.image),
  ].filter((image): image is string => {
    if (!image || seen.has(image)) return false;
    seen.add(image);
    return true;
  });
  return [candidates[0] ?? null, carried, candidates[1] ?? null, candidates[2] ?? null];
}

type Rect = { x: number; y: number; w: number; h: number };

/**
 * A drawing never sits under text: the rows keep their left edge (the shrunk word lines up with it)
 * and end short of the exp drawing. Rows end at (W + 1050) / 2, the drawing starts near W - 445, so
 * the rows give up (W + 1050) / 2 - (W - 460) = 985 - W / 2 on the right (1000px - 50vw with the scrollbar).
 */
const EXP_ART_ROOM = 'xl:pr-[max(0px,calc(1000px-50vw))]';

function cover(ctx: CanvasRenderingContext2D, image: HTMLImageElement | undefined, rect: Rect) {
  if (!image?.naturalWidth || !image.naturalHeight) return;
  const scale = Math.max(rect.w / image.naturalWidth, rect.h / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  ctx.drawImage(image, rect.x + (rect.w - width) / 2, rect.y + (rect.h - height) / 2, width, height);
}

export default function WorkReveal(): JSX.Element {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => { redrawRef.current?.(); }, [progress]);

  useEffect(() => {
    if (reduced || !canvasAvailable) return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const section = sectionRef.current;
    const overlay = carryRef.current;
    const rows = rowsRef.current;
    if (!canvas || !stage || !section || !overlay || !rows) return;
    const ctx = canvas.getContext('2d');
    const scratch = document.createElement('canvas');
    const ink = scratch.getContext('2d');
    if (!ctx || !ink) { setCanvasAvailable(false); return; }

    let disposed = false;
    let frame: number | null = null;
    let hiddenSource: HTMLElement | null = null;
    let originalVisibility = '';
    const images = new Map<string, HTMLImageElement>();
    const restoreSource = () => {
      if (hiddenSource) hiddenSource.style.visibility = originalVisibility;
      hiddenSource = null;
    };
    const getImage = (url: string | null) => {
      if (!url) return undefined;
      let image = images.get(url);
      if (!image) {
        image = new Image();
        image.onload = schedule;
        image.onerror = schedule;
        image.src = url;
        images.set(url, image);
      }
      return image;
    };

    function draw() {
      frame = null;
      if (disposed || !ctx || !ink || !canvas || !stage || !section || !overlay || !rows) return;
      const sr = stage.getBoundingClientRect();
      const width = sr.width;
      const height = sr.height;
      if (!width || !height) return;
      const mobile = width < 720;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = scratch.width = Math.round(width * dpr);
        canvas.height = scratch.height = Math.round(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      // Tangerine runs small for its em size: ~1.4x what a block face needed.
      const fontFamily = getComputedStyle(stage).getPropertyValue('--font-display').trim() || "'Tangerine', cursive";
      let size = Math.min(width * 0.42, height * 0.64);
      ctx.font = `700 ${size}px ${fontFamily}`;
      size *= Math.min(1, (width - 32) / ctx.measureText('work.').width);
      const font = `700 ${size}px ${fontFamily}`;
      ctx.font = font;
      const letters = [...'work'];
      const widths = letters.map((letter) => ctx.measureText(letter).width);
      const wordWidth = widths.reduce((sum, value) => sum + value, 0);
      const dot = size * 0.13;
      const totalWidth = wordWidth + dot + size * 0.05;
      const ascent = ctx.measureText('work').actualBoundingBoxAscent || size * 0.73;
      const box: Rect = { x: (width - totalWidth) / 2, y: (height - ascent) / 2, w: totalWidth, h: ascent };
      const base = box.y + ascent;
      const endScale = mobile ? (width - 32) / box.w * 0.62 : Math.min(0.42, 440 / box.w);
      const endX = mobile ? 16 : Math.max(24, (width - Math.min(1050, width - 48)) / 2);
      const endY = height * (mobile ? 0.11 : 0.12);
      const p = progressRef.current;
      const move = ease(range(p, 0.30, 0.52));
      const scale = lerp(1, endScale, move);
      const ox = lerp(0, endX - box.x * endScale, move);
      const rowsTop = endY + box.h * endScale + (mobile ? 22 : 34);
      // On short screens the rows can run past the visible part of the pinned stage
      // (the stage keeps a 680px minimum). Once they are in, glide word and rows up together.
      const visible = Math.min(height, window.innerHeight - (parseFloat(getComputedStyle(stage).top) || 0));
      const overflow = Math.max(0, rowsTop + rows.offsetHeight + 24 - visible);
      const shift = overflow * ease(range(p, 0.64, 0.92));
      const oy = lerp(0, endY - box.y * endScale, move) - shift;
      const arrival = clamp(1 - section.getBoundingClientRect().top / window.innerHeight);
      const source = document.querySelector<HTMLElement>('[data-carry-source]');
      const carried = source?.dataset.carrySrc || null;
      const urls = letterImages(carried, projects, slides);
      const carriedImage = getImage(carried);
      const sepia = getComputedStyle(stage).getPropertyValue('--primary').trim() || '#3f220c';
      const dissolve = range(p, 0, 0.06);
      if (hiddenSource !== source || arrival === 0 || !carried) restoreSource();
      if (source && carried && arrival > 0 && !hiddenSource) {
        hiddenSource = source;
        originalVisibility = source.style.visibility;
        source.style.visibility = 'hidden';
      }
      overlay.style.opacity = source && carried && arrival > 0 ? String(1 - dissolve) : '0';
      if (source && carried && arrival > 0 && dissolve < 1) {
        const from = source.getBoundingClientRect();
        const t = ease(arrival);
        Object.assign(overlay.style, {
          left: `${lerp(from.left, box.x + sr.left, t)}px`,
          top: `${lerp(from.top, box.y + sr.top, t) + Math.sin(arrival * Math.PI) * 40}px`,
          width: `${lerp(from.width, box.w, t)}px`, height: `${lerp(from.height, box.h, t)}px`,
          borderRadius: `${lerp(10, 4, t)}px`, backgroundImage: `url(${JSON.stringify(carried)})`,
        });
      }
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);
      ctx.globalAlpha = carried ? (arrival >= 1 ? 1 : 0) : arrival;
      let x = box.x;
      letters.forEach((letter, index) => {
        ink.setTransform(dpr, 0, 0, dpr, 0, 0);
        ink.clearRect(0, 0, width, height);
        ink.save();
        ink.font = font;
        ink.fillStyle = sepia;
        ink.fillText(letter, x, base);
        ink.globalCompositeOperation = 'source-atop';
        cover(ink, carriedImage, box);
        const wipe = ease(range(p, 0.07 + index * 0.035, 0.15 + index * 0.035));
        const image = getImage(urls[index]);
        ink.beginPath();
        ink.rect(box.x, box.y + box.h * (1 - wipe), box.w, box.h * wipe + 1);
        ink.clip();
        ink.fillStyle = sepia;
        ink.fillRect(box.x, box.y, box.w, box.h);
        cover(ink, image, box);
        ink.restore();
        ctx.drawImage(scratch, 0, 0, width, height);
        const labelOpacity = range(p, 0.14, 0.22) * (1 - range(move, 0, 0.3));
        if (labelOpacity > 0) {
          const project = projects.find((item) => item.kind === 'work' && item.image === urls[index]);
          const slide = slides.find((item) => item.image === urls[index]);
          ctx.save();
          ctx.globalAlpha *= labelOpacity;
          ctx.font = `13px Kalam, cursive`;
          ctx.textAlign = 'center';
          ctx.fillStyle = sepia;
          ctx.fillRect(x + widths[index] / 2, base + 10, 1, 12);
          const number = project ? String(projects.filter((item) => item.kind === 'work').indexOf(project) + 1).padStart(2, '0') : '—';
          ctx.fillText(number, x + widths[index] / 2, base + 38);
          if (!mobile) ctx.fillText(project?.name ?? (slide ? slideLetterNames[slide.label] ?? slide.label : ''), x + widths[index] / 2, base + 54, widths[index] - 8);
          ctx.restore();
        }
        x += widths[index];
      });
      ctx.fillStyle = sepia;
      // A round full stop: a square block reads wrong beside script.
      ctx.beginPath();
      ctx.arc(x + size * 0.05 + dot / 2, base - dot / 2, dot / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      rows.style.top = `${rowsTop - shift}px`;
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
    void document.fonts?.ready.then(schedule);
    // Canvas text does not ask for a font by itself: load Tangerine, then redraw.
    void document.fonts?.load("700 64px 'Tangerine'").then(schedule, () => {});
    schedule();
    return () => {
      disposed = true;
      redrawRef.current = null;
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      images.forEach((image) => { image.onload = null; image.onerror = null; });
      restoreSource();
      overlay.style.opacity = '0';
      rows.style.top = '';
      rows.querySelectorAll<HTMLElement>('[data-experience-row]').forEach((row) => {
        row.style.opacity = '';
        row.style.transform = '';
      });
    };
  }, [reduced, canvasAvailable, projects, slides]);

  return (
    <section id="work" ref={sectionRef} aria-labelledby="work-heading" className="relative bg-background text-foreground" style={staticView ? undefined : { height: '300svh' }}>
      <div ref={stageRef} className={staticView ? 'relative isolate px-4 py-16 sm:px-6' : 'sticky top-[var(--nav-h,4rem)] h-[calc(100svh-var(--nav-h,4rem))] min-h-[680px] overflow-hidden'}>
        <h2 id="work-heading" className={staticView ? 'mx-auto mb-8 max-w-[1050px] font-display text-[clamp(5.6rem,25vw,11.2rem)] font-bold leading-none text-primary' : 'sr-only'}>Work.</h2>
        {/* First construction lines of gear a: the notebook journey begins here. */}
        {/* Static stage: its own stacking context, the drawing below the rows. Animated stage: the rows are positioned and come later, so they already paint on top. */}
        {/* The drawing fills the stage's right ~445px; at xl the rows stop short of it (EXP_ART_ROOM), below xl it hides. */}
        <NotebookArt stage="exp" className={`absolute top-1/2 right-0 w-[min(100%,1200px)] -translate-y-1/2 opacity-80 max-xl:hidden ${staticView ? '-z-10' : ''}`} />
        {!staticView && <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />}
        {!staticView && <div ref={carryRef} data-work-carry aria-hidden="true" className="pointer-events-none fixed z-50 bg-primary bg-cover bg-center opacity-0" />}
        <div ref={rowsRef} className={`${staticView ? 'mx-auto max-w-[1050px]' : 'absolute inset-x-4 sm:inset-x-6 mx-auto max-w-[1050px]'} ${EXP_ART_ROOM}`}>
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
