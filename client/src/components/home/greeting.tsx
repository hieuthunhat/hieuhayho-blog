import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { clamp, ease, lerp, range, usePrefersReducedMotion, useScrollProgress } from '@/lib/scroll-stage';
import { useIntro } from '@/lib/use-intro';
import { bootSoundOnce } from '@/lib/boot-sound';
import AboutCard from './about-card';
import { createGreetingCanvas } from './greeting-canvas';

type Frame = { width: number; height: number; x: number; y: number; photoWidth: number; photoHeight: number };
const EMPTY_FRAME: Frame = { width: 0, height: 0, x: 0, y: 0, photoWidth: 0, photoHeight: 0 };
// Fake console boot before the word draws: the bar fills over BOOT_FILL, holds at
// 100% and fades, then the canvas timeline (0 → 6.4s) starts at BOOT seconds.
const BOOT_FILL = 1.9;
const BOOT = 2.3;
const INTRO = 6.4;
// Uneven fill with two stalls so it reads like real loading, not a tween.
const BOOT_KEYS: Array<[number, number]> = [[0, 0], [0.14, 0.18], [0.3, 0.37], [0.48, 0.41], [0.62, 0.74], [0.78, 0.82], [0.9, 0.97], [1, 1]];
function bootFill(x: number): number {
  for (let i = 1; i < BOOT_KEYS.length; i++) {
    const [x1, y1] = BOOT_KEYS[i];
    if (x <= x1) { const [x0, y0] = BOOT_KEYS[i - 1]; return lerp(y0, y1, (x - x0) / (x1 - x0)); }
  }
  return 1;
}

export default function Greeting(): JSX.Element {
  const intro = useIntro();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof createGreetingCanvas>>(null);
  const started = useRef<number | null>(null);
  const progress = useScrollProgress(sectionRef);
  const reduced = usePrefersReducedMotion();
  const [canvasMissing, setCanvasMissing] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const [selected, setSelected] = useState(0);
  const [frame, setFrame] = useState<Frame>(EMPTY_FRAME);
  const [booting, setBooting] = useState(true);
  const bootRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const staticMode = reduced || canvasMissing;
  const sp = staticMode ? 1 : range(progress, 0, 0.4);
  const count = intro?.slides.length ?? 0;
  const stretches = range(progress, 0.42, 1) * count;
  const active = staticMode ? Math.min(selected, Math.max(0, count - 1)) : Math.min(Math.max(0, count - 1), Math.floor(stretches));
  const railProgress = staticMode ? 1 : clamp(stretches - active);
  const morph = ease(range(sp, 0.5, 0.7));
  const curtain = ease(range(sp, 0.72, 0.82));
  const currentSp = useRef(sp);
  currentSp.current = sp;

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(pointer: coarse)');
    const update = () => setCoarse(media.matches);
    update(); media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (staticMode || !canvasRef.current) return;
    renderer.current = createGreetingCanvas(canvasRef.current, { word: 'xin chào' });
    if (!renderer.current) { setCanvasMissing(true); return; }
    let disposed = false;
    const resize = () => {
      renderer.current?.resize();
      const t = (performance.now() - (started.current ?? performance.now())) / 1000 - BOOT;
      if (currentSp.current > 0) renderer.current?.draw(INTRO, currentSp.current);
      else if (t >= 0) renderer.current?.draw(t, 0);
    };
    window.addEventListener('resize', resize);
    // Rebuild metrics when the bundled font finishes loading, without replaying the intro.
    void document.fonts?.ready.then(() => { if (!disposed) resize(); });
    return () => {
      disposed = true;
      window.removeEventListener('resize', resize);
      renderer.current = null;
    };
  }, [staticMode]);

  // Boot chime as the word starts drawing; dropped once the visitor has scrolled past it.
  const showBoot = !staticMode && booting && sp === 0;
  // Scrolling skips the boot for good, so scrolling back up never replays it.
  useEffect(() => { if (sp > 0) setBooting(false); }, [sp]);
  useEffect(() => {
    if (staticMode || booting) return;
    return bootSoundOnce(() => currentSp.current <= 0.22);
  }, [staticMode, booting]);

  useEffect(() => {
    if (staticMode || !renderer.current || sp > 0.22) return;
    let raf = 0;
    const draw = (now: number) => {
      started.current ??= now;
      const elapsed = (now - started.current) / 1000;
      const t = elapsed - BOOT;
      if (sp === 0 && t < 0) {
        // Boot bar: write straight to the DOM, no React render per frame.
        const fill = bootFill(clamp(elapsed / BOOT_FILL));
        if (barRef.current) barRef.current.style.transform = `scaleX(${fill})`;
        if (percentRef.current) percentRef.current.textContent = `${Math.round(fill * 100)}%`;
        if (bootRef.current) bootRef.current.style.opacity = String(1 - range(elapsed, BOOT - 0.25, BOOT));
        raf = requestAnimationFrame(draw);
        return;
      }
      setBooting(false);
      // Native scrolling can skip the load animation immediately.
      renderer.current?.draw(sp > 0 ? Math.max(INTRO, t) : t, sp);
      if (t < INTRO && sp === 0) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [sp, staticMode]);

  useLayoutEffect(() => {
    if (staticMode) return;
    const measure = () => {
      const stage = stageRef.current?.getBoundingClientRect();
      const photo = photoRef.current?.getBoundingClientRect();
      if (!stage || !photo) return;
      setFrame({ width: stage.width, height: stage.height, x: photo.left - stage.left,
        y: photo.top - stage.top, photoWidth: photo.width, photoHeight: photo.height });
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    if (stageRef.current) observer?.observe(stageRef.current);
    if (photoRef.current) observer?.observe(photoRef.current);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, [intro, staticMode, active]);

  useEffect(() => {
    if (!staticMode && sp < 0.6) document.documentElement.dataset.pageTone = 'dark';
    else delete document.documentElement.dataset.pageTone;
    return () => { delete document.documentElement.dataset.pageTone; };
  }, [sp, staticMode]);

  // The site nav and the section index stay out of the way until the about card lands.
  const introPhase = !staticMode && sp < 0.62;
  useEffect(() => {
    if (introPhase) document.documentElement.dataset.homeIntro = '';
    else delete document.documentElement.dataset.homeIntro;
    return () => { delete document.documentElement.dataset.homeIntro; };
  }, [introPhase]);

  const select = (index: number) => {
    if (index < 0 || index >= count) return;
    if (staticMode) { setSelected(index); return; }
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    // Aim a little past the slide's start: scrollY settles on a whole pixel, and
    // landing a hair short of the boundary would floor back to the slide before.
    window.scrollTo({ top: window.scrollY + rect.top + Math.max(0, rect.height - window.innerHeight) * (0.42 + (index + 0.02) * 0.58 / count), behavior: 'smooth' });
  };

  const in1 = ease(range(sp, 0.2, 0.32));
  const in2 = ease(clamp((sp - 0.2) / 0.12 * 1.25 - 0.25));
  const out1 = ease(clamp((sp - 0.36) / 0.1 * 1.25 - 0.25));
  const out2 = ease(range(sp, 0.36, 0.46));
  const scale = frame.width ? lerp(1, frame.photoWidth / frame.width, morph) : 1;
  const centerX = lerp(frame.width / 2, frame.x + frame.photoWidth / 2, morph);
  const centerY = lerp(frame.height / 2, frame.y + frame.photoHeight / 2, morph);
  const paper = ease(range(sp, 0.5, 0.6));
  const background = `rgb(${Math.round(lerp(4, 255, paper))}, ${Math.round(lerp(6, 255, paper))}, ${Math.round(lerp(26, 255, paper))})`;

  return (
    <section id="xin-chao" ref={sectionRef} style={staticMode ? undefined : { height: `${count * (coarse ? 100 : 140) + 480}svh` }}>
      <h1 className="sr-only">xin chào — I'm Hiếu, a Software Engineer</h1>
      <div ref={stageRef} className={staticMode ? 'relative bg-background pb-12 pt-28' : 'sticky top-0 h-svh overflow-hidden'}
        style={staticMode ? undefined : { backgroundColor: background, backgroundImage: `radial-gradient(circle, ${paper < 0.5 ? 'rgba(96,165,250,.25)' : 'rgba(29,78,216,.25)'} 1px, transparent 1px)`, backgroundSize: '40px 40px' }}>
        {staticMode ? (
          <div aria-hidden="true" className="mx-auto mb-12 max-w-5xl px-6 text-center text-[clamp(4rem,14vw,11rem)] font-bold leading-none tracking-tighter text-foreground">
            <span className="block min-[561px]:inline">xin </span><span>chào.</span>
          </div>
        ) : (
          <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" style={{ visibility: sp > 0.22 ? 'hidden' : 'visible' }} />
        )}
        {showBoot && (
          <div ref={bootRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="w-[min(320px,64vw)] font-mono text-[11px] tracking-widest text-blue-200/80">
              <div className="mb-2.5 flex justify-between">
                <span>booting hieu.dev</span>
                <span ref={percentRef} className="tabular-nums text-blue-100">0%</span>
              </div>
              <div className="h-[3px] overflow-hidden rounded-full bg-white/10">
                <div ref={barRef} className="h-full origin-left bg-[#60a5fa] shadow-[0_0_12px_#60a5fa]" style={{ transform: 'scaleX(0)' }} />
              </div>
            </div>
          </div>
        )}
        <div id="about" className={staticMode ? 'relative mx-auto w-[calc(100%-24px)] max-w-[1050px] sm:w-[calc(100%-48px)]' : 'absolute left-1/2 top-[calc(50%+2rem)] z-10 w-[calc(100%-24px)] max-w-[1050px] -translate-x-1/2 -translate-y-1/2 sm:w-[calc(100%-48px)]'}
          style={{ opacity: staticMode ? 1 : ease(range(sp, 0.58, 0.68)), visibility: sp < 0.58 ? 'hidden' : 'visible', pointerEvents: sp >= 0.76 ? 'auto' : 'none' }}>
          {intro && <AboutCard intro={intro} active={active} onSelect={select} railProgress={railProgress}
            revealProgress={staticMode ? 1 : ease(range(sp, 0.62, 0.76))} photoRef={photoRef} />}
        </div>
        {!staticMode && <>
          <div aria-hidden="true" className="pointer-events-none absolute z-20 bg-[#2563eb]" style={{
            opacity: sp >= 0.2 && curtain < 1 ? 1 : 0,
            left: lerp(0, frame.x, morph), top: lerp(0, frame.y, morph),
            width: lerp(frame.width, frame.photoWidth, morph), height: lerp(frame.height, frame.photoHeight, morph),
            borderRadius: 10 * morph, clipPath: `inset(0 0 ${curtain * 100}% 0)`,
          }} />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-hidden text-white" style={{
            opacity: range(sp, 0.19, 0.21) * (1 - range(sp, 0.6, 0.7)), transformOrigin: '0 0',
            transform: `translate(${centerX - frame.width / 2 * scale}px, ${centerY - frame.height / 2 * scale}px) scale(${scale})`,
          }}>
            <span className="absolute left-7 top-6 font-mono text-xs tracking-widest" style={{ opacity: 1 - range(sp, 0.36, 0.41) }}>01 — greeting</span>
            <div className="absolute left-[7vw] right-[4vw] top-1/2 -translate-y-1/2 text-[clamp(30px,7.6vw,140px)] font-bold leading-[.9] tracking-[-.05em]">
              <span className="block" style={{ transform: `translateX(${-(1 - in1) * 62 - out1 * 4}vw) skewX(${(1 - in1) * -14 + out1 * 10}deg)` }}>I'm Hiếu</span>
              <span className="-mt-[.06em] ml-[1.2em] block text-[#0b1240]" style={{ transform: `translateX(${(1 - in2) * 62 + out2 * 8}vw) skewX(${(1 - in2) * 14 - out2 * 10}deg)` }}>a Software Engineer</span>
            </div>
          </div>
        </>}
      </div>
    </section>
  );
}
