import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { clamp, ease, lerp, range, usePrefersReducedMotion, useScrollProgress } from '@/lib/scroll-stage';
import { useIntro } from '@/lib/use-intro';
import { GREETING_PORTRAIT } from '@/content/default-intro';
import { bootSession, createBootSound } from '@/lib/boot-sound';
import AboutCard from './about-card';
import { createGreetingCanvas } from './greeting-canvas';

type Frame = { width: number; height: number; x: number; y: number; photoWidth: number; photoHeight: number };
const EMPTY_FRAME: Frame = { width: 0, height: 0, x: 0, y: 0, photoWidth: 0, photoHeight: 0 };
// Console-style boot before the word draws: the bar fills over BOOT_FILL and
// ignores every press until it is full. Then it offers Vie / Eng (browsers only
// allow sound after a gesture, and the pick is that gesture): the pick plays the
// boot sound, sets the word, the bar fades over BOOT_FADE, and the canvas
// timeline (0 → INTRO s) starts. Once per page load; scrolling skips it (in Vie).
const BOOT_FILL = 1.9;
const BOOT_FADE = 0.25;
const INTRO = 6.4;
export const GREETING_WORDS = { vi: 'xin chào', en: 'hello' } as const;
type Lang = keyof typeof GREETING_WORDS;
const LANGS: Array<[Lang, string]> = [['vi', 'Vie'], ['en', 'Eng']];
// Keys that would scroll the page away from the greeting while it waits.
const SCROLL_KEYS = new Set([' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End']);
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
  const [booting, setBooting] = useState(() => !bootSession.done);
  const [waiting, setWaiting] = useState(false);
  const [lang, setLang] = useState<Lang>(() => bootSession.lang);
  const word = GREETING_WORDS[lang];
  const waitingRef = useRef(false);
  waitingRef.current = waiting;
  const soundRef = useRef<ReturnType<typeof createBootSound> | null>(null);
  const pressed = useRef(false);
  const fadeFrom = useRef<number | null>(null);
  const introStart = useRef<number | null>(null);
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
    renderer.current = createGreetingCanvas(canvasRef.current, { word });
    if (!renderer.current) { setCanvasMissing(true); return; }
    let disposed = false;
    const resize = () => {
      renderer.current?.resize();
      if (currentSp.current > 0) renderer.current?.draw(INTRO, currentSp.current);
      else if (introStart.current !== null) renderer.current?.draw((performance.now() - introStart.current) / 1000, 0);
    };
    window.addEventListener('resize', resize);
    // Rebuild metrics when the bundled font finishes loading, without replaying the intro.
    void document.fonts?.ready.then(() => { if (!disposed) resize(); });
    return () => {
      disposed = true;
      window.removeEventListener('resize', resize);
      renderer.current = null;
    };
  }, [staticMode, word]);

  const showBoot = !staticMode && booting && sp === 0;
  // Scrolling skips the boot (and its sound) for good: scrolling back up shows the finished word.
  useEffect(() => {
    if (sp === 0 || !booting) return;
    bootSession.done = true;
    introStart.current ??= -1e9;
    setWaiting(false);
    setBooting(false);
  }, [sp, booting]);

  // The pick is the gesture that starts the sound, so it plays every time.
  // Nothing before the bar is full counts: no sound, nothing remembered.
  const choose = (next: Lang) => {
    if (!waitingRef.current || pressed.current) return;
    pressed.current = true;
    bootSession.lang = next;
    setLang(next);
    soundRef.current?.play();
    setWaiting(false);
  };
  const chooseRef = useRef(choose);
  chooseRef.current = choose;

  // Keyboard visitors land on the choice (Space/Enter pick, ←/→ move, ↓ scrolls past the boot),
  // unless they are already focused on something else.
  useEffect(() => {
    if (!waiting) return;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    bootRef.current?.querySelector<HTMLButtonElement>('[data-boot-choice]')?.focus({ preventScroll: true });
  }, [waiting]);

  useEffect(() => {
    if (staticMode || !booting) return;
    soundRef.current = createBootSound();
    const keydown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const onChoice = event.target instanceof Element && event.target.closest('[data-boot-choice]');
      if (SCROLL_KEYS.has(event.key) && !onChoice) event.preventDefault();
      const key = event.key.toLowerCase();
      if (key === 'v') chooseRef.current('vi');
      else if (key === 'e') chooseRef.current('en');
    };
    window.addEventListener('keydown', keydown);
    return () => { window.removeEventListener('keydown', keydown); soundRef.current = null; };
  }, [staticMode, booting]);

  useEffect(() => {
    if (staticMode || !renderer.current || sp > 0.22) return;
    let raf = 0;
    const draw = (now: number) => {
      started.current ??= now;
      if (booting) {
        if (sp > 0) return;
        // Boot bar: write straight to the DOM, no React render per frame.
        const elapsed = (now - started.current) / 1000;
        const fill = bootFill(clamp(elapsed / BOOT_FILL));
        if (barRef.current) barRef.current.style.transform = `scaleX(${fill})`;
        if (percentRef.current) percentRef.current.textContent = `${Math.round(fill * 100)}%`;
        if (elapsed >= BOOT_FILL) {
          // Full: idle until the press (the loop restarts when `waiting` flips back).
          if (!pressed.current) { setWaiting(true); return; }
          fadeFrom.current ??= now;
          const fade = clamp((now - fadeFrom.current) / 1000 / BOOT_FADE);
          if (bootRef.current) bootRef.current.style.opacity = String(1 - fade);
          if (fade >= 1) {
            bootSession.done = true;
            introStart.current = now;
            setBooting(false);
            return;
          }
        }
        raf = requestAnimationFrame(draw);
        return;
      }
      introStart.current ??= now;
      const t = (now - introStart.current) / 1000;
      // Native scrolling can skip the load animation immediately.
      renderer.current?.draw(sp > 0 ? Math.max(INTRO, t) : t, sp);
      if (t < INTRO && sp === 0) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [sp, staticMode, booting, waiting]);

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
    window.scrollTo({ top: window.scrollY + rect.top + Math.max(0, rect.height - window.innerHeight) * (0.42 + (index + 0.02) * 0.58 / count), behavior: 'instant' });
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
    <section id="xin-chao" ref={sectionRef} style={staticMode ? undefined : { height: `${count * (coarse ? 70 : 90) + 480}svh` }}>
      <h1 className="sr-only">{word} — I'm Hieu, a Software Engineer</h1>
      <div ref={stageRef} className={staticMode ? 'relative bg-background pb-12 pt-28' : 'sticky top-0 h-svh overflow-hidden'}
        style={staticMode ? undefined : { backgroundColor: background, backgroundImage: `radial-gradient(circle, ${paper < 0.5 ? 'rgba(96,165,250,.25)' : 'rgba(29,78,216,.25)'} 1px, transparent 1px)`, backgroundSize: '40px 40px' }}>
        {staticMode ? (
          <div aria-hidden="true" className="mx-auto mb-12 max-w-5xl px-6 text-center text-[clamp(4rem,14vw,11rem)] font-bold leading-none tracking-tighter text-foreground">
            {word.includes(' ') ? <><span className="block min-[561px]:inline">{word.slice(0, word.lastIndexOf(' ') + 1)}</span><span>{word.slice(word.lastIndexOf(' ') + 1)}.</span></> : <span>{word}.</span>}
          </div>
        ) : (
          <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" style={{ visibility: sp > 0.22 ? 'hidden' : 'visible' }} />
        )}
        {showBoot && (
          <div ref={bootRef} className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="w-[min(320px,64vw)] font-mono text-[11px] tracking-widest text-blue-200/80">
              <div aria-hidden="true" className="mb-2.5 flex justify-between">
                <span>booting hieu.dev</span>
                <span ref={percentRef} className="tabular-nums text-blue-100">0%</span>
              </div>
              <div aria-hidden="true" className="h-[3px] overflow-hidden rounded-full bg-white/10">
                <div ref={barRef} className="h-full origin-left bg-[#60a5fa] shadow-[0_0_12px_#60a5fa]" style={{ transform: 'scaleX(0)' }} />
              </div>
              <div role="group" aria-label="choose a language" className="mt-7 flex h-9 justify-center gap-3"
                onKeyDown={(event) => {
                  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                  const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button')];
                  const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
                  buttons[(at + (event.key === 'ArrowRight' ? 1 : buttons.length - 1)) % buttons.length]?.focus();
                }}>
                {waiting && LANGS.map(([code, label]) => (
                  <button key={code} type="button" data-boot-choice onClick={() => choose(code)}
                    className="pointer-events-auto min-w-20 animate-[boot-choice_.5s_ease-out_both] rounded-md border border-blue-300/40 px-4 text-xs tracking-[0.3em] text-blue-100 transition-[border-color,box-shadow,color] hover:border-[#60a5fa] hover:text-white hover:shadow-[0_0_12px_#60a5fa] focus-visible:border-[#60a5fa] focus-visible:text-white focus-visible:shadow-[0_0_12px_#60a5fa] focus-visible:outline-none">
                    {label}
                  </button>
                ))}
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
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-hidden text-white [container-type:size]" style={{
            opacity: range(sp, 0.19, 0.21) * (1 - range(sp, 0.6, 0.7)), transformOrigin: '0 0',
            transform: `translate(${centerX - frame.width / 2 * scale}px, ${centerY - frame.height / 2 * scale}px) scale(${scale})`,
          }}>
            <span className="absolute left-7 top-6 font-mono text-xs tracking-widest" style={{ opacity: 1 - range(sp, 0.36, 0.41) }}>01 — greeting</span>
            <div className="absolute left-[7vw] right-[4vw] top-1/2 -translate-y-1/2 text-[clamp(30px,7.6vw,140px)] font-bold leading-[.9] tracking-[-.05em]">
              <span className="block" style={{ transform: `translateX(${-(1 - in1) * 62 - out1 * 4}vw) skewX(${(1 - in1) * -14 + out1 * 10}deg)` }}>I'm Hieu</span>
              <span className="-mt-[.06em] ml-[1.2em] block text-[#0b1240]" style={{ transform: `translateX(${(1 - in2) * 62 + out2 * 8}vw) skewX(${(1 - in2) * 14 - out2 * 10}deg)` }}>a Software Engineer</span>
            </div>
            <figure data-greeting-portrait className="absolute bottom-[calc(50%+16px)] right-[7vw] w-[min(clamp(120px,20vw,340px),calc((42cqh_-_58px)*0.8_+_18px))]" style={{ transform: `translateX(${(1 - in1) * 40 + out1 * 4}vw)` }}>
              <div className="relative border border-white/45 p-2">
                {['-left-1.5 -top-1.5 border-l border-t', '-right-1.5 -top-1.5 border-r border-t', '-bottom-1.5 -left-1.5 border-b border-l', '-bottom-1.5 -right-1.5 border-b border-r'].map((corner) => <span key={corner} className={`absolute size-3 border-white ${corner}`} />)}
                <div className="aspect-[4/5] overflow-hidden rounded-[18px] bg-white/10" style={GREETING_PORTRAIT ? undefined : { backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,.16) 0 1px, transparent 1px 9px)' }}>
                  {GREETING_PORTRAIT && <img src={GREETING_PORTRAIT} alt="" decoding="async" className="h-full w-full object-cover" />}
                </div>
              </div>
              <figcaption className="mt-2 whitespace-nowrap font-mono text-[11px] tracking-wide text-white/80 sm:tracking-widest">fig. 00 — portrait</figcaption>
            </figure>
          </div>
        </>}
      </div>
    </section>
  );
}
