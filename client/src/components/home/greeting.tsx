import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { clamp, ease, lerp, range, usePrefersReducedMotion, useScrollProgress } from '@/lib/scroll-stage';
import { useIntro } from '@/lib/use-intro';
import { getSound } from '@/lib/sound';
import { GREETING_PORTRAIT } from '@/content/default-intro';
import SoundToggle from '@/components/layout/sound-toggle';
import AboutCard from './about-card';
import NotebookArt from './notebook-art';
import { createCandleScene, HELLO_DONE, TIMING, type SceneState } from './candle-scene';

/*
 * The home intro (spec 2026-12-19-notebook-site-design.md, "Intro"): a dark desk fades in, the
 * first press lights the candle (and starts the fire's sound: browsers only allow sound after a
 * gesture), the second unrolls the scroll while the quill writes "Hello". The page is locked
 * from the first press until Hello is written. Scrolling before the first press skips to the
 * end state, silently. Once per page load: coming back to home shows the end state.
 * Scrolling on then dives into the paper and hands over to the "I'm Hieu" panel and about card.
 */

export type IntroPhase = 'dark' | 'lit' | 'opening' | 'done' | 'skipped';
export type IntroEvent = { type: 'press'; at: number } | { type: 'scroll' } | { type: 'written' };
type IntroState = { phase: IntroPhase; mounted: number; litAt: number | null; openAt: number | null };

export function introReducer(s: IntroState, e: IntroEvent): IntroState {
  if (e.type === 'press') {
    if (s.phase === 'dark' && e.at >= s.mounted + TIMING.fadeIn) return { ...s, phase: 'lit', litAt: e.at };
    if (s.phase === 'lit' && s.litAt !== null && e.at >= s.litAt + TIMING.litReady) return { ...s, phase: 'opening', openAt: e.at };
    return s;
  }
  if (e.type === 'scroll') return s.phase === 'dark' ? { ...s, phase: 'skipped' } : s;
  return s.phase === 'opening' ? { ...s, phase: 'done' } : s;
}

/** Once per page load: set by the first press or a skip. */
export const introSession: { done: boolean } = { done: false };

// The scene as it stands once Hello is written, for a skip or a return visit.
const END = { lit: 30, open: HELLO_DONE };
const STILL: SceneState = { t: 0, lit: null, open: null, zoomIn: 0, still: true };
// Keys that would scroll the page away while it is locked.
const SCROLL_KEYS = new Set([' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End']);
const DARK: [number, number, number] = [13, 8, 5];
// Home's plain paper (globals.css, --color-paper on home).
const PAPER: [number, number, number] = [242, 229, 202];
const INK_RGB = '58,36,16';

type Frame = { width: number; height: number; x: number; y: number; photoWidth: number; photoHeight: number };
const EMPTY_FRAME: Frame = { width: 0, height: 0, x: 0, y: 0, photoWidth: 0, photoHeight: 0 };
type Prompt = 'light' | 'unroll' | null;
const PROMPTS = { light: 'Light the candle', unroll: 'Unroll the scroll' } as const;

const seconds = () => performance.now() / 1000;

export default function Greeting(): JSX.Element {
  const intro = useIntro();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const promptRef = useRef<HTMLButtonElement>(null);
  const sceneRef = useRef<ReturnType<typeof createCandleScene>>(null);
  const lastScene = useRef<SceneState | null>(null);
  const progress = useScrollProgress(sectionRef);
  const reduced = usePrefersReducedMotion();
  const [canvasMissing, setCanvasMissing] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const [selected, setSelected] = useState(0);
  const [frame, setFrame] = useState<Frame>(EMPTY_FRAME);
  const [state, setState] = useState<IntroState>(() => ({
    phase: introSession.done ? 'skipped' : 'dark', mounted: seconds(), litAt: null, openAt: null,
  }));
  const stateRef = useRef(state);
  const [prompt, setPrompt] = useState<Prompt>(null);
  const fireOn = useRef(false);
  const scratched = useRef(false);
  const staticMode = reduced || canvasMissing;
  const sp = staticMode ? 1 : range(progress, 0, 0.4);
  const spRef = useRef(sp);
  spRef.current = sp;
  const count = intro?.slides.length ?? 0;
  const stretches = range(progress, 0.42, 1) * count;
  const active = staticMode ? Math.min(selected, Math.max(0, count - 1)) : Math.min(Math.max(0, count - 1), Math.floor(stretches));
  const railProgress = staticMode ? 1 : clamp(stretches - active);
  const morph = ease(range(sp, 0.5, 0.7));
  const curtain = ease(range(sp, 0.72, 0.82));
  const sheetX = frame.width ? lerp(1, frame.photoWidth / frame.width, morph) : 1;
  const sheetY = frame.height ? lerp(1, frame.photoHeight / frame.height, morph) : 1;
  const onScreen = !staticMode && sp < 0.22;

  // Every phase change goes through here: the ref is updated at once (a double press sees it),
  // and the sound follows the transition, not the render.
  const send = (event: IntroEvent) => {
    const prev = stateRef.current;
    const next = introReducer(prev, event);
    if (next === prev) return;
    stateRef.current = next;
    setState(next);
    const sound = getSound();
    if (next.phase === 'lit') {
      introSession.done = true;
      sound.unlock();
      sound.fire('full');
      fireOn.current = true;
    } else if (next.phase === 'opening') {
      sound.play('unroll');
    } else if (next.phase === 'done') {
      sound.fire('ambient');
    } else if (next.phase === 'skipped') {
      introSession.done = true;
    }
  };
  const sendRef = useRef(send);
  sendRef.current = send;

  const sceneAt = (now: number): SceneState => {
    const s = stateRef.current;
    const zoomIn = ease(range(spRef.current, 0, 0.2));
    if (s.phase === 'skipped') return { t: now - s.mounted, ...END, zoomIn };
    return {
      t: now - s.mounted,
      lit: s.litAt === null ? null : now - s.litAt,
      open: s.openAt === null ? null : now - s.openAt,
      zoomIn,
    };
  };
  const sceneAtRef = useRef(sceneAt);
  sceneAtRef.current = sceneAt;

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(pointer: coarse)');
    const update = () => setCoarse(media.matches);
    update(); media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  // The scene: drawn once, still, for reduced motion; animated by the loop below otherwise.
  useEffect(() => {
    if (!canvasRef.current) return;
    const scene = createCandleScene(canvasRef.current);
    if (!scene) { setCanvasMissing(true); return; }
    sceneRef.current = scene;
    if (reduced) { lastScene.current = STILL; scene.draw(STILL); }
    // A resize or a rotation redraws the same moment; it never restarts the intro.
    const resize = () => {
      scene.resize();
      if (lastScene.current) scene.draw(lastScene.current);
    };
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      scene.dispose?.();
      sceneRef.current = null;
    };
  }, [reduced, canvasMissing]);

  // The loop: every frame while something moves, a ~30 fps flicker otherwise, nothing once
  // the scene has scrolled away. It also shows the prompts and times the quill's sounds.
  useEffect(() => {
    if (reduced || !onScreen || !sceneRef.current) return;
    let raf = 0;
    let last = -Infinity;
    const tick = (ms: number) => {
      raf = requestAnimationFrame(tick);
      const now = ms / 1000;
      const s = stateRef.current;
      if (s.phase === 'opening' && s.openAt !== null) {
        const open = now - s.openAt;
        if (open >= TIMING.write[0] && !scratched.current) {
          scratched.current = true;
          getSound().play('scratch', { seconds: TIMING.write[1] - TIMING.write[0] });
        }
        if (open >= HELLO_DONE) sendRef.current({ type: 'written' });
      }
      const current = stateRef.current;
      setPrompt(current.phase === 'dark' && now >= current.mounted + TIMING.fadeIn ? 'light'
        : current.phase === 'lit' && current.litAt !== null && now >= current.litAt + TIMING.litReady ? 'unroll' : null);
      const moving = current.phase === 'opening' || now - current.mounted < TIMING.fadeIn
        || (current.litAt !== null && now - current.litAt < TIMING.litReady);
      if (!moving && ms - last < 33) return;
      last = ms;
      lastScene.current = sceneAtRef.current(now);
      sceneRef.current?.draw(lastScene.current);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, onScreen, canvasMissing]);

  // Scrolling before the first press skips the intro; once lit, the page is locked.
  useEffect(() => {
    if (!staticMode && sp > 0) send({ type: 'scroll' });
  });

  const locked = state.phase === 'lit' || state.phase === 'opening';
  useEffect(() => {
    if (!locked) return;
    const html = document.documentElement;
    html.dataset.introLock = '';
    // Focus (Tab, find in page, a screen reader reading ahead) still scrolls an overflow-hidden
    // page; pull it back, or the scene would leave the screen and its loop would stop mid-intro.
    const top = window.scrollY;
    const hold = () => { if (window.scrollY !== top) window.scrollTo(0, top); };
    const block = (event: Event) => event.preventDefault();
    const keydown = (event: KeyboardEvent) => {
      if (!SCROLL_KEYS.has(event.key) || event.metaKey || event.ctrlKey || event.altKey) return;
      // Space on the prompt presses it.
      if (event.key === ' ' && event.target instanceof Element && event.target.closest('[data-intro-prompt]')) return;
      event.preventDefault();
    };
    window.addEventListener('wheel', block, { passive: false });
    window.addEventListener('touchmove', block, { passive: false });
    window.addEventListener('keydown', keydown);
    window.addEventListener('scroll', hold);
    return () => {
      delete html.dataset.introLock;
      window.removeEventListener('scroll', hold);
      window.removeEventListener('wheel', block);
      window.removeEventListener('touchmove', block);
      window.removeEventListener('keydown', keydown);
    };
  }, [locked]);

  // Hello is written on a clock, not only by the loop: the lock never outlives the writing,
  // even if no frame runs (a background tab, a scene off screen).
  const openAt = state.phase === 'opening' ? state.openAt : null;
  useEffect(() => {
    if (openAt === null) return;
    const timer = setTimeout(() => sendRef.current({ type: 'written' }), Math.max(0, (openAt + HELLO_DONE - seconds()) * 1000) + 50);
    return () => clearTimeout(timer);
  }, [openAt]);

  // Leaving home puts the fire out.
  useEffect(() => () => { if (fireOn.current) getSound().fire('off'); }, []);

  const shownPrompt: Prompt = staticMode ? null
    : prompt === 'light' && state.phase === 'dark' ? 'light'
      : prompt === 'unroll' && state.phase === 'lit' ? 'unroll' : null;

  // Keyboard visitors land on the prompt, unless they are already focused on something else.
  useEffect(() => {
    if (!shownPrompt) return;
    const focused = document.activeElement;
    if (focused && focused !== document.body) return;
    promptRef.current?.focus({ preventScroll: true });
  }, [shownPrompt]);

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

  // index.html boots home dark so the first paint is not cream; the stage is dark from here on.
  useEffect(() => { delete document.documentElement.dataset.boot; }, []);

  // The page tone and the hidden nav follow the scroll, but only once it has been measured:
  // the first render guesses 0, and a return to home past the intro must not flag the intro
  // for a frame (the nav would start to slide away and back).
  const [measured, setMeasured] = useState(false);
  useLayoutEffect(() => setMeasured(true), []);

  const dark = measured && !staticMode && sp < 0.6;
  useLayoutEffect(() => {
    if (dark) document.documentElement.dataset.pageTone = 'dark';
    else delete document.documentElement.dataset.pageTone;
    return () => { delete document.documentElement.dataset.pageTone; };
  }, [dark]);

  // The site nav and the section index stay out of the way until the about card lands.
  const introPhase = measured && !staticMode && sp < 0.62;
  useLayoutEffect(() => {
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
  const toPaper = ease(range(sp, 0, 0.2));
  // The dive's last step: the candle scene fades out onto the page's own paper below it,
  // so the hand-off has no seam (candle-scene.ts never paints that paper itself).
  const sceneFade = 1 - ease(range(toPaper, 0.6, 1));
  const background = `rgb(${DARK.map((c, i) => Math.round(lerp(c, PAPER[i], toPaper))).join(',')})`;

  return (
    <section id="hello" ref={sectionRef} style={staticMode ? undefined : { height: `${count * (coarse ? 70 : 90) + 480}svh` }}>
      <h1 className="sr-only">Hello — I'm Hieu, a Software Engineer</h1>
      <div ref={stageRef} className={staticMode ? 'relative overflow-x-clip bg-paper pb-12 pt-28' : 'sticky top-0 h-svh overflow-x-clip'}
        style={staticMode ? undefined : { backgroundColor: toPaper < 1 ? background : 'transparent' }}>
        {/* The pinned stage clips only sideways: the About drawing's last band runs on below it,
            onto the Experience page and its seam drawing, instead of being cut at the stage's edge. */}
        {/* Once the room has given way to the page, the stage is the site's one sheet of old paper:
            the page's own (the same fixed paper), so the margin's cord (sheet-thread.tsx) shows on it. */}
        {!staticMode && toPaper < 1 && <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-paper" style={{ opacity: toPaper }} />}
        {canvasMissing ? (
          <div aria-hidden="true" className="mx-auto mb-12 max-w-5xl px-6 text-center font-display text-[clamp(7rem,22vw,15rem)] font-bold leading-none text-ink">Hello</div>
        ) : (
          <canvas ref={canvasRef} aria-hidden="true"
            className={reduced ? 'mx-auto mb-12 block h-[min(70svh,640px)] w-[min(100%-24px,1050px)] rounded-sm shadow-[0_1px_0_rgba(58,36,16,.2)]' : 'absolute inset-0 h-full w-full'}
            style={reduced ? undefined : { visibility: sp > 0.22 ? 'hidden' : 'visible', opacity: sceneFade }} />
        )}
        {shownPrompt && (
          <div className="absolute inset-x-0 bottom-[12%] z-10 flex justify-center">
            <button key={shownPrompt} ref={promptRef} type="button" data-intro-prompt
              onClick={() => send({ type: 'press', at: seconds() })}
              className="group flex animate-[intro-prompt_1.2s_ease-out_both] flex-col items-center px-6 py-2 text-[#f1dfb4] outline-none [text-shadow:0_0_14px_rgba(255,170,80,.5)] transition-[text-shadow,color] duration-500 hover:text-[#fff0c8] hover:[text-shadow:0_0_24px_rgba(255,170,80,.8)]">
              <span className="font-display text-5xl font-bold leading-none sm:text-6xl">{PROMPTS[shownPrompt]}</span>
              {/* Keyboard focus: a hand-drawn underline instead of a box. */}
              <span aria-hidden="true" className="mt-1 h-px w-0 bg-current opacity-60 transition-[width] duration-500 group-hover:w-3/4 group-focus-visible:w-3/4" />
              <span className="mt-2 text-sm opacity-55">{coarse ? 'Tap' : 'Click, or press Enter'}</span>
            </button>
          </div>
        )}
        {/* Hello is written and the page is free again: say how to go on, until the reader does. */}
        {!staticMode && state.phase === 'done' && sp === 0 && (
          <div aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-[12%] z-10 flex animate-[intro-prompt_1.2s_ease-out_both] flex-col items-center px-6 py-2 text-[#f1dfb4] [text-shadow:0_0_14px_rgba(255,170,80,.5)]">
            <span className="font-display text-5xl font-bold leading-none sm:text-6xl">Turn the page</span>
            <span className="mt-2 text-sm opacity-55">{coarse ? 'Swipe up' : 'Scroll, or press ↓'}</span>
          </div>
        )}
        {introPhase && (
          <div className="absolute right-2.5 top-2.5 z-40" style={{ color: toPaper < 0.5 ? 'var(--color-paper)' : 'var(--color-ink)' }}>
            <SoundToggle />
          </div>
        )}
        <div id="about" className={staticMode ? 'relative isolate mx-auto w-[calc(100%-24px)] max-w-[1050px] sm:w-[calc(100%-48px)]' : 'absolute left-1/2 top-[calc(50%+2rem)] z-10 w-[calc(100%-24px)] max-w-[1050px] -translate-x-1/2 -translate-y-1/2 sm:w-[calc(100%-48px)]'}
          style={{ opacity: staticMode ? 1 : ease(range(sp, 0.58, 0.68)), visibility: sp < 0.58 ? 'hidden' : 'visible', pointerEvents: sp >= 0.76 ? 'auto' : 'none' }}>
          {/* The studies around the card: it lies over the drawing's middle (ABOUT_SLOT), so they never sit under its text. */}
          <NotebookArt stage="about" progress={staticMode ? undefined : ease(range(sp, 0.6, 0.92))}
            className="absolute left-1/2 top-1/2 -z-10 w-[157.15%] max-w-none -translate-x-1/2 -translate-y-1/2 max-md:hidden" />
          {intro && <AboutCard intro={intro} active={active} onSelect={select} railProgress={railProgress}
            revealProgress={staticMode ? 1 : ease(range(sp, 0.62, 0.76))} photoRef={photoRef} />}
        </div>
        {!staticMode && <>
          {/* A sheet of the same paper: it fills the screen, then shrinks into the portrait slot.
              Its box stays the stage's; only the transform moves it, so a scroll step costs no layout.
              The radius and the hairline are divided by the scale so they land at 10px and 1px. */}
          <div aria-hidden="true" data-cover-sheet className="pointer-events-none absolute z-20 bg-paper" style={{
            opacity: sp >= 0.2 && curtain < 1 ? 1 : 0,
            left: 0, top: 0, width: frame.width, height: frame.height, transformOrigin: '0 0',
            transform: `translate(${lerp(0, frame.x, morph)}px, ${lerp(0, frame.y, morph)}px) scale(${sheetX}, ${sheetY})`,
            borderRadius: `${10 * morph / sheetX}px / ${10 * morph / sheetY}px`, clipPath: `inset(0 0 ${curtain * 100}% 0)`,
            border: `solid rgba(${INK_RGB},${0.35 * morph})`, borderWidth: `${1 / sheetY}px ${1 / sheetX}px`,
          }} />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-hidden text-ink [container-type:size]" style={{
            opacity: range(sp, 0.19, 0.21) * (1 - range(sp, 0.6, 0.7)), transformOrigin: '0 0',
            transform: `translate(${centerX - frame.width / 2 * scale}px, ${centerY - frame.height / 2 * scale}px) scale(${scale})`,
          }}>
            <span className="absolute left-7 top-6 text-sm tracking-wide" style={{ opacity: 1 - range(sp, 0.36, 0.41) }}>01 — Greeting</span>
            {/* Name and portrait as one group, centred: the portrait sits beside the name (above it on phones). */}
            <div className="absolute inset-0 flex items-center justify-center gap-[clamp(32px,5vw,96px)] px-[7vw] max-md:flex-col-reverse max-md:items-start max-md:gap-8">
            <div className="min-w-0 leading-[.9]">
              <span className="block font-display text-[clamp(64px,15vw,260px)] font-bold" style={{ transform: `translateX(${-(1 - in1) * 62 - out1 * 4}vw) skewX(${(1 - in1) * -14 + out1 * 10}deg)` }}>I'm Hieu</span>
              <span className="ml-[1.2em] mt-[.15em] block text-[clamp(22px,4.6vw,84px)] text-sanguine" style={{ transform: `translateX(${(1 - in2) * 62 + out2 * 8}vw) skewX(${(1 - in2) * 14 - out2 * 10}deg)` }}>a Software Engineer</span>
            </div>
            <figure data-greeting-portrait className="w-[min(clamp(120px,20vw,340px),calc((62cqh_-_58px)*0.8_+_18px))] shrink-0 max-md:w-[min(150px,calc((40cqh_-_58px)*0.8_+_18px))]" style={{ transform: `translateX(${(1 - in1) * 40 + out1 * 4}vw)` }}>
              <div className="relative border border-ink/45 p-2">
                {['-left-1.5 -top-1.5 border-l border-t', '-right-1.5 -top-1.5 border-r border-t', '-bottom-1.5 -left-1.5 border-b border-l', '-bottom-1.5 -right-1.5 border-b border-r'].map((corner) => <span key={corner} className={`absolute size-3 border-ink ${corner}`} />)}
                <div className="aspect-[4/5] overflow-hidden border border-ink/70 bg-ink/5 outline outline-1 outline-offset-[3px] outline-ink/30" style={GREETING_PORTRAIT ? undefined : { backgroundImage: `repeating-linear-gradient(135deg, rgba(${INK_RGB},.16) 0 1px, transparent 1px 9px)` }}>
                  {GREETING_PORTRAIT && <img src={GREETING_PORTRAIT} alt="" decoding="async" className="h-full w-full object-cover" />}
                </div>
              </div>
              <figcaption className="mt-2 whitespace-nowrap text-sm text-soft">Fig. 00 — Portrait</figcaption>
            </figure>
            </div>
          </div>
        </>}
      </div>
    </section>
  );
}
