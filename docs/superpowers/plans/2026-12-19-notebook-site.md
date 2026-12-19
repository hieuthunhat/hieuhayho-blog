# Notebook site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the whole public site into a Renaissance notebook by candlelight: a candle → scroll → quill "Hello" intro with sound, Tangerine + Kalam handwriting everywhere, one contact sheet as the footer of every public page, and paper/ink restyles of blog, contact and 404.

**Architecture:** One theme change in `client/src/globals.css` (paper/ink tokens, two fonts) carries most of the restyle; each public component then drops its blue/white classes. The intro is a canvas renderer (`candle-scene.ts`, static desk pre-rendered once per resize, light composited per frame) driven by a small phase reducer in `greeting.tsx`. All audio goes through one page-wide sound module (`lib/sound.ts`) with a persisted mute state.

**Tech Stack:** React 18, Vite 5, Tailwind 4, vitest + Testing Library (jsdom), canvas 2D, Web Audio, `@fontsource/tangerine`, `@fontsource/kalam`.

**Spec:** `docs/superpowers/specs/2026-12-19-notebook-site-design.md` (approved 2026-12-19). Mockups: `.superpowers/brainstorm/94539-1797635492/content/{fonts,contact-footer,blog}.html`.

## Global Constraints

- All visible copy English; Vietnamese names without diacritics: `Nguyen Trong Hieu`, `Ha Noi`, `Hieu`. Italian notes keep their Latin-1 accents.
- Fonts: Tangerine (display: name, titles, headings) and Kalam (everything read). Code (`pre`, `code`, editor code) stays monospace on dark ink. IM Fell English only for the decorative Italian notes. Geist, Cormorant Garamond, Dancing Script and Italianno are removed.
- Colours: paper `#f4ead2`, contact sheet parchment `#e8d4a8`, ink `#3a2410`, sepia `#3f220c`, sanguine `#a8462a`. No blue and no white cards on public pages; the only dark surface is the intro.
- A drawing never sits under or over text, links or form fields, at any width.
- No sound before the visitor's first click or key. Mute state in `localStorage`, respected on the next visit.
- Reduced motion and no-canvas paths keep working; keyboard path through the intro; all current link targets kept; `/admin` has no footer sheet; admin only gets colours and fonts.
- Client only: no API or type changes.
- Verify with `npm run typecheck && npm run test:client && npm run build:client` from the repo root.
- Push `master-2` only (Vercel preview). Never push `master` without the owner's approval.

## Review Focus

1. **Double press during the intro** (an impatient visitor clicks twice fast): the second press before `unroll the scroll` is shown must not open the scroll. Test in Task 5.
2. **Leaving home mid-intro** (back button, typed URL): the fire stops and the scroll lock is released. Test in Task 5.
3. **Resize or phone rotation during the intro**: the scene redraws at the same moment and does not restart. Test in Task 5.
4. **`localStorage` throws** (Safari private mode, blocked storage): the mute toggle still works for the session. Test in Task 2.
5. **Coming back to home in the same page load** (blog → home): no replay and no fire; the end state shows and the page scrolls. Test in Task 5.

## File map

| File | Responsibility | Task |
|---|---|---|
| `client/src/globals.css`, `client/package.json` | Tokens, fonts, paper body, admin paper | 1 |
| `client/src/__tests__/notebook-look.test.ts` (new) | Guard: no diacritics, no blueprint classes, no removed fonts in public sources | 1, shrunk by every task |
| `client/src/lib/sound.ts` (new; replaces `lib/boot-sound.ts`) | All site audio, mute state | 2 |
| `client/src/components/layout/sound-toggle.tsx` (new), `nav.tsx` | Mute button; paper nav; gesture unlock | 3 |
| `client/src/lib/notebook/hello.ts` (new), `components/home/candle-scene.ts` (new; replaces `greeting-canvas.ts`) | Quill letterforms; intro renderer | 4 |
| `client/src/components/home/greeting.tsx` | Intro phases, scroll lock, sound cues, paper panel | 5 |
| `client/src/lib/notebook/stages.ts`, `components/layout/footer.tsx`, `components/home/contact-cta.tsx`, `stay-connected.tsx` | The contact sheet | 6 |
| `client/src/routes/home.tsx`, `components/home/{chapters,section-index,section-title,about-card,work-reveal,work-grid,tools-card}.tsx` | Paper chapters, page-shift sound | 7 |
| `client/src/routes/{blogs,blog-detail,contact,not-found}.tsx`, `components/blog/*`, `components/layout/page-header.tsx`, `components/blog/wax-seal.tsx` (new) | Other pages | 8 |
| `.impeccable.md`, `CHANGELOG.md`, `docs/superpowers/plans/2026-12-19-notebook-site-owner-checklist.md` (new) | Docs and the owner's admin checklist | 9 |

---

### Task 1: Theme, fonts and the look guard

**Files:**
- Modify: `client/package.json`, `client/src/globals.css`
- Modify (copy only): `client/src/content/default-intro.ts`, `content/socials.tsx`, `components/home/contact-cta.tsx`, `components/home/stay-connected.tsx`, `components/home/greeting.tsx`, `components/layout/footer.tsx`
- Create: `client/src/__tests__/notebook-look.test.ts`
- Test: existing tests that assert the old copy (`greeting.test.tsx` h1, `contact-cta.test.tsx` "Hà Nội", `footer.test.tsx`, `stay-connected.test.tsx`)

**Interfaces:**
- Produces: tokens `--font-display` (Tangerine), `--font-sans` (Kalam), `--font-fell` (IM Fell), `--font-mono` (monospace stack), colours `--color-paper #f4ead2`, `--color-parchment #e8d4a8`, `--color-ink #3a2410`, `--color-sepia #3f220c`, `--color-sanguine #a8462a`, so `bg-paper`, `text-ink`, `font-display` etc. exist in Tailwind. `--font-hand` and `--font-name` are removed; their two users (`stay-connected.tsx`, `footer.tsx`) switch to `font-display`.
- Produces: `PENDING` in `notebook-look.test.ts`, a `Set<string>` of source paths not yet restyled. Tasks 3, 5, 6, 7, 8 delete their paths from it; Task 9 asserts it is empty.

- [ ] **Step 1: Write the guard test**

`import.meta.glob` (eager, `?raw`) over `/src/components/{home,layout,blog}/*.{ts,tsx}`, `/src/routes/*.tsx`, `/src/content/*.{ts,tsx}`, `/src/lib/notebook/*.ts`, `/src/lib/sound.ts`, `/src/globals.css`. Three checks:

```ts
const VIETNAMESE = /[ăđơưĂĐƠƯ\u1EA0-\u1EF9]/;               // Latin-1 (Italian à è é) stays allowed
const BLUEPRINT = /\bblue-\d|#2563eb|#60a5fa|#1d4ed8|#3552a8|#172554|\bbg-white\b/i;
const OLD_FONTS = /Geist|Cormorant|Dancing Script|Italianno/;

it.each(files)('%s has no Vietnamese diacritics', (path) => expect(source(path)).not.toMatch(VIETNAMESE));
it.each(files)('%s loads none of the removed fonts', (path) => expect(source(path)).not.toMatch(OLD_FONTS));
it.each(files.filter((p) => !PENDING.has(p)))('%s has no blueprint colours', (path) => expect(source(path)).not.toMatch(BLUEPRINT));
```

`PENDING` starts as every globbed path except `/src/globals.css` and `/src/content/*`.

- [ ] **Step 2: Run it and see it fail**

Run: `cd client && npx vitest run src/__tests__/notebook-look.test.ts`
Expected: FAIL on diacritics (`default-intro.ts`, `socials.tsx`, `footer.tsx`, `contact-cta.tsx`, `stay-connected.tsx`, `greeting.tsx`), old fonts (`globals.css`, `greeting-canvas.ts`, `work-reveal.tsx` if it names Geist) and blueprint (`globals.css`).

- [ ] **Step 3: Swap the fonts**

From the repo root (`client` is an npm workspace): `npm i -w client @fontsource/tangerine @fontsource/kalam` and `npm uninstall -w client @fontsource-variable/geist @fontsource/cormorant-garamond @fontsource/dancing-script @fontsource/italianno`. Commit the root `package-lock.json`; leave the stray `client/package-lock.json` as it is. Import `tangerine/400.css`, `tangerine/700.css`, `kalam/300.css`, `kalam/400.css`, `kalam/700.css`; keep both IM Fell imports.

- [ ] **Step 4: Rewrite the theme in `globals.css`**

- `@theme`: the colour and font tokens from Interfaces; drop `--color-blueprint-*`.
- `body`: `background-color: var(--color-paper)`, a subtle fibre/vignette (`radial-gradient` only, no image file), `color: var(--color-ink)`, `font-family: var(--font-sans)`, `font-size: 18px`, `line-height: 1.5`.
- `@theme inline`: `--font-sans: 'Kalam', cursive`; `--font-heading: var(--font-display)`.
- `:root` shadcn tokens move to paper/ink (`--background` paper, `--foreground` ink, `--card` `#f7efdc`, `--primary` sepia, `--primary-foreground` paper, `--border`/`--input` sepia at ~25 %, `--ring` sanguine, `--muted-foreground` ink at ~65 %), so admin and shared `ui/` components follow without edits.
- `html[data-area='admin'] body`: plain paper, no texture.
- `pre, code, kbd, samp { font-family: var(--font-mono) }`, and `pre` on `#2a1a0c` with paper-coloured text.
- Any CSS in the file still naming the old fonts or blue (`.section-title`, `.stay-phrase`, `boot-choice` keyframes): switch to the new tokens or delete if only the old boot used it.

- [ ] **Step 5: Copy without diacritics**

`Nguyễn Trọng Hiếu` → `Nguyen Trong Hieu`, `Hiếu` → `Hieu`, `Hà Nội` → `Ha Noi` in the listed files; in `stay-connected.tsx` delete the `['Giữ liên lạc nhé', 'Tiếng Việt']` entry. `greeting-canvas.ts` and the `xin chào` word stay until Task 4/5 delete them: add both to a `LEGACY` set the diacritics and fonts checks skip, with a comment that Task 5 removes it.

- [ ] **Step 6: Update the tests that asserted old copy, then run everything**

Run: `npm run typecheck && npm run test:client`
Expected: PASS, guard included.

- [ ] **Step 7: Commit**

```bash
git add client/package.json package-lock.json client/src
git commit -m "feat(client): paper and ink theme with Tangerine and Kalam; English-only copy guard"
```

---

### Task 2: The sound module

**Files:**
- Create: `client/src/lib/sound.ts`, `client/src/lib/__tests__/sound.test.ts`
- Delete: `client/src/lib/boot-sound.ts`, `client/src/lib/__tests__/boot-sound.test.ts`, `client/public/sounds/boot.m4a`
- Maybe create: `client/public/sounds/{fire,unroll,scratch,shift}.mp3` (CC0 only)

**Interfaces:**
- Produces:

```ts
export type Cue = 'unroll' | 'scratch' | 'shift';
export type FireLevel = 'off' | 'full' | 'ambient';
export const SOUND_FILES: Record<Cue | 'fire', string>;   // '/sounds/<name>.mp3'
export const MUTE_KEY = 'hieu.sound.muted';
export const SHIFT_GAP_MS = 600;
export type Sound = {
  unlock(): void;              // call inside a click/key handler; idempotent; creates the AudioContext
  readonly unlocked: boolean;
  play(cue: Cue, opts?: { seconds?: number }): void;  // no-op when locked or muted; 'scratch' lasts `seconds`
  fire(level: FireLevel): void;   // level is remembered: unmuting resumes it, muting silences it
  readonly muted: boolean;
  setMuted(muted: boolean): void; // persists to MUTE_KEY; muting stops what is playing
  subscribe(listener: () => void): () => void;
};
export function getSound(): Sound;                 // one per page load
export function useSoundMuted(): [boolean, (muted: boolean) => void];  // useSyncExternalStore
export function useGestureUnlock(): void;          // first pointerdown/keydown on window → getSound().unlock()
export function resetSoundForTests(): void;
```

- [ ] **Step 1: Write the failing tests** (reuse the `FakeContext` + `stub()` proxy from the deleted `boot-sound.test.ts`)

- `creates no AudioContext before unlock, and play()/fire() before unlock are silent` → `contexts === 0`.
- `unlock creates one context; a second unlock does not` → `contexts === 1`.
- `prefers the file; falls back to synthesis for 404 and for the SPA's index.html` (fetch stub returning bytes / 404 / `<!doctype` text; count `createBufferSource` vs `createOscillator`/noise buffers).
- `plays at most one shift per 600 ms` → three `play('shift')` at t=0, 300, 650 ms (`vi.useFakeTimers()` + `performance.now` via `vi.setSystemTime`) produce two plays.
- `remembers mute across page loads` → `setMuted(true)`; `resetSoundForTests()`; `getSound().muted === true` and `localStorage[MUTE_KEY] === '1'`.
- `muting stops the fire and unmuting resumes it at the same level` (gain value read from the stub, or a spy on the fire source's `stop`).
- `still toggles when localStorage throws` → stub `localStorage.getItem/setItem` to throw; `setMuted(true)` makes `muted === true`, no exception. (Review Focus 4)
- `useGestureUnlock unlocks on the first pointerdown and removes its listeners`.

- [ ] **Step 2: Run them and see them fail**

Run: `cd client && npx vitest run src/lib/__tests__/sound.test.ts`
Expected: FAIL, `Cannot find module '../sound'`.

- [ ] **Step 3: Implement `lib/sound.ts`**

Files are prefetched on `getSound()`'s first call and decoded after unlock (same "not decodable means no file" rule as `boot-sound.ts`). Synthesis recipes, one per cue: fire = looped brown noise through a low-pass (~900 Hz) plus random crackle clicks (short band-passed noise bursts, ~3–8/s); unroll = band-passed noise sweep 400→2.5 kHz over ~1.2 s with amplitude wobble; scratch = high-passed noise (>2 kHz) gated in short strokes for `seconds`; shift = a ~0.35 s band-passed noise swish. Master gains: fire full 0.35, ambient 0.08, one-shots 0.25, shift 0.12 (tune by ear in Task 9). Everything routes through one master gain so mute is a single ramp to 0.

- [ ] **Step 4: Look for CC0 recordings**

Search freesound.org (licence filter "Creative Commons 0") or another CC0 library for candle/fire loop, parchment unroll, quill scratch and paper slide. Keep a file only if its licence page says CC0 and it is under ~150 KB (mono, ~96 kbps mp3); note URL, author and licence for Task 9's `CHANGELOG.md`. If a file cannot be fetched without signing in, skip it: synthesis covers that cue.

- [ ] **Step 5: Delete the boot sound**, then run the tests

Run: `npm run typecheck && npx vitest run src/lib/__tests__/sound.test.ts` (in `client/`)
Expected: sound tests PASS. `greeting.tsx` still imports `boot-sound`: leave a one-line shim `export { … }` only if typecheck needs it, deleted in Task 5. Prefer moving `bootSession` into `greeting.tsx` now.

- [ ] **Step 6: Commit**

```bash
git add -A client/src/lib client/public/sounds
git commit -m "feat(client): page-wide sound module with fire, unroll, scratch and page-shift cues"
```

---

### Task 3: Nav on paper with the mute toggle

**Files:**
- Create: `client/src/components/layout/sound-toggle.tsx`
- Modify: `client/src/components/layout/nav.tsx`
- Test: `client/src/components/layout/__tests__/nav.test.tsx`, new `__tests__/sound-toggle.test.tsx`

**Interfaces:**
- Consumes: `useSoundMuted`, `useGestureUnlock` (Task 2).
- Produces: `export default function SoundToggle({ className }: { className?: string }): JSX.Element` — a `<button type="button">` whose accessible name is `sound on` when sound plays and `sound off` when muted, with a small inline-SVG quill (on) / quill with a stroke through it (off). Task 5 places a second one in the intro.

- [ ] **Step 1: Failing tests**

- `sound-toggle`: starts as `sound on`; click → name `sound off` and `localStorage[MUTE_KEY] === '1'`; a second click → `sound on`.
- `nav`: renders a `sound on` button; links stay `work`, `writing`, `contact`; the active link gets `aria-current="page"` and the sanguine underline class; nav no longer has any `blue` class (covered by the guard once `nav.tsx` leaves `PENDING`).

- [ ] **Step 2: Run, expect FAIL** (`npx vitest run src/components/layout`)

- [ ] **Step 3: Implement**

`nav.tsx`: paper background (`bg-paper/90` with backdrop blur, bottom border in sepia at ~20 %), Kalam links in ink, active/hover in sanguine with a hand-drawn underline (reuse the `.section-title-line` SVG idea or a CSS `text-decoration` in sanguine, 2px, `underline-offset-4`), logo kept, `<SoundToggle />` at the end of the list, `useGestureUnlock()` called in `Nav` (it renders on every page). Keep the `data-home-intro` slide-away and `has-focus-visible` behaviour; `in-data-[page-tone=dark]:bg-white!` becomes `bg-paper!`. Remove `nav.tsx` and `sound-toggle.tsx` from `PENDING`.

- [ ] **Step 4: Run, expect PASS** (`npx vitest run src/components/layout src/__tests__`)

- [ ] **Step 5: Commit** — `feat(client): paper nav with a remembered sound toggle`

---

### Task 4: Quill letterforms and the candle scene renderer

**Files:**
- Create: `client/src/lib/notebook/hello.ts`, `client/src/components/home/candle-scene.ts`
- Test: `client/src/lib/__tests__/hello.test.ts`, `client/src/components/home/__tests__/candle-scene.test.ts`

**Interfaces:**
- Produces (`hello.ts`):

```ts
export type Pt = [x: number, y: number];          // unit box: x 0..1 across the word, y 0..1 with baseline at 0.72
export const HELLO_STROKES: ReadonlyArray<ReadonlyArray<Pt>>;   // in writing order
export function strokeSlice(k: number): Pt[][];  // the part a quill has written at fraction k (by arc length)
```

- Produces (`candle-scene.ts`):

```ts
export const TIMING = { fadeIn: 1.2, litReady: 1.0, zoom: [0, 1.6], unroll: [0.4, 2.4], write: [2.4, 4.8] } as const;
export const HELLO_DONE = 4.8;   // seconds after the second press
export type SceneState = {
  t: number;              // seconds since the scene mounted
  lit: number | null;     // seconds since the first press, null before it
  open: number | null;    // seconds since the second press, null before it
  zoomIn: number;         // 0..1 scroll hand-off: camera dives into the open paper until it fills the viewport
  still?: boolean;        // reduced motion: no flicker, draw the end state
};
export function flicker(t: number): number;   // deterministic, always within [0.82, 1.12]
export function createCandleScene(canvas: HTMLCanvasElement): { resize(): void; draw(s: SceneState): void } | null;
```

- [ ] **Step 1: Failing tests**

- `hello`: `strokeSlice(0)` is empty; `strokeSlice(1)` deep-equals `HELLO_STROKES`; written length grows monotonically over k = 0, .1, …, 1; at k = .5 the written length is half the total ±1 %; every point lies in the unit box.
- `candle-scene`: `flicker` stays in range over 10 000 samples and is the same for the same `t`; `createCandleScene` returns `null` when `getContext` returns `null`; with a stub 2D context, `draw` at `{ lit: null }` makes no `fillText` call of `Hello` and draws no flame (spy on `arc`/gradient creation is enough to tell flame from no flame; pick one and assert it); `resize` builds the desk bitmap once (one `document.createElement('canvas')` per resize, none per `draw`).

- [ ] **Step 2: Run, expect FAIL** (`npx vitest run src/lib/__tests__/hello.test.ts src/components/home/__tests__/candle-scene.test.ts`)

- [ ] **Step 3: Write `HELLO_STROKES`**

A connected copperplate-style `Hello` in the Tangerine spirit: capital H as two downstrokes and a looped crossbar, then `e`, two looped `l`s and `o` as one continuous stroke; 40–80 points per stroke, hand-tuned, no font lookup.

- [ ] **Step 4: Implement the renderer**

- On `resize`: DPR-scaled canvas; build an offscreen canvas with the static desk (wood planks with grain hatch and a front edge, candleholder, rolled scroll in the middle, quill on the left, candle on the right) using the notebook drawing language (seeded hatch from `lib/notebook/rng.ts`, sepia ink lines). It is drawn fully lit; light is applied per frame.
- Per `draw`: fill `#0d0805`; if `lit === null`, draw the desk at ~6 % alpha (barely visible); else draw it under a radial light centred on the flame, radius and alpha scaled by `flicker(t)` (flare: radius eased from 0 to full over the first 0.6 s of `lit`), shadows of scroll and quill offset away from the flame; the flame itself (two-tone teardrop, gradient core) jitters ±1.5 px with `flicker`.
- After `open`: camera zooms toward the scroll over `TIMING.zoom`; the scroll unrolls top→bottom over `TIMING.unroll` (paper rectangle clipped by a rolling edge with a curled lip); the quill moves along `strokeSlice(k)` over `TIMING.write`, drawing ink as it goes.
- `zoomIn` 0→1: continue the zoom into the paper until paper (`#f4ead2`) covers the viewport — this is where the greeting panel takes over.
- `still: true`: no flicker (`flicker` treated as 1), draw the end state (open scroll, full `Hello`, lit desk).
- Hold 60 fps: per frame only a few `drawImage`s, one gradient, the flame and the stroke path; no per-frame hatch.

- [ ] **Step 5: Run, expect PASS**; then `npm run typecheck`.

- [ ] **Step 6: Commit** — `feat(client): candle scene renderer and quill Hello letterforms`

---

### Task 5: The intro in `greeting.tsx`

**Files:**
- Modify: `client/src/components/home/greeting.tsx`
- Delete: `client/src/components/home/greeting-canvas.ts`
- Test: `client/src/components/home/__tests__/greeting.test.tsx` (replace the boot tests; keep the about-card, tab, slide and portrait tests)

**Interfaces:**
- Consumes: `createCandleScene`, `TIMING`, `HELLO_DONE`, `SceneState` (Task 4); `getSound` (Task 2); `SoundToggle` (Task 3).
- Produces (exported for tests, same file):

```ts
export type IntroPhase = 'dark' | 'lit' | 'opening' | 'done' | 'skipped';
export type IntroEvent = { type: 'press'; at: number } | { type: 'scroll' } | { type: 'written' };
export function introReducer(s: { phase: IntroPhase; mounted: number; litAt: number | null; openAt: number | null }, e: IntroEvent): typeof s;
export const introSession: { done: boolean };   // once per page load
```

Reducer rules: in `dark`, a press at `at ≥ mounted + TIMING.fadeIn` → `lit` (`litAt = at`), earlier presses are ignored; in `lit`, a press at `at ≥ litAt + TIMING.litReady` → `opening`; `written` in `opening` → `done`; `scroll` in `dark` → `skipped`; `scroll` in `lit`/`opening` is ignored (locked); everything else is a no-op.

- [ ] **Step 1: Failing tests** (mock `createCandleScene` like the old `createGreetingCanvas` mock; reuse `manualFrames`; spy on `getSound()` methods)

- `introReducer`: the table above, one `it` per row.
- h1 reads `Hello — I'm Hieu, a Software Engineer`.
- `shows "light the candle" once the scene has faded in; a click lights it, starts the fire, then offers "unroll the scroll"` → after first press `unlock` and `fire('full')` called once.
- `a second press before "unroll the scroll" shows does nothing` (Review Focus 1).
- `the second press unrolls: plays unroll, then scratch for the writing, and releases the page after Hello` → `play('unroll')`, `play('scratch', { seconds: 2.4 })`; `fire('ambient')` after `HELLO_DONE`.
- `locks scrolling from the first press until Hello is written` → `document.documentElement.dataset.introLock` set in `lit`/`opening`, a `wheel` event's `defaultPrevented` is true then, attribute gone in `done`.
- `scrolling before the first press skips to the end state with no sound` → `unlock` not called, scene drawn with `open` ≥ `HELLO_DONE`.
- `leaving home mid-intro stops the fire and releases the lock` → unmount in `opening`; `fire('off')` called, `introLock` gone (Review Focus 2).
- `a resize redraws the same moment` → `resize` then `draw` called with the same `lit`/`open` it had before (Review Focus 3).
- `coming back to home in the same page load shows the end state, no prompt, no fire` (`introSession.done = true` before render) (Review Focus 5).
- Keyboard: focus lands on the prompt button when nothing else is focused; Enter and Space press it.
- `the intro has its own sound toggle while the nav is hidden` → a `sound on` button inside `#hello`.
- Reduced motion: canvas drawn once with `still: true`, no prompt, no section height, no sound; no canvas: a Tangerine `Hello` on paper, about card visible.
- Panel: `I'm Hieu` and `a Software Engineer` on paper, portrait frame in ink; no element with `bg-[#2563eb]`.

- [ ] **Step 2: Run, expect FAIL** (`npx vitest run src/components/home/__tests__/greeting.test.tsx`)

- [ ] **Step 3: Implement**

- Section id `#xin-chao` → `#hello`; check `rg -n "xin-chao"` across `client/src` and fix any reference.
- The rAF loop builds a `SceneState` from the reducer state and `performance.now()`, draws while the scene is animating (`t < fadeIn`, flicker while not still, until `HELLO_DONE` after open) and keeps a light 30 fps flicker loop while the scene is on screen (`sp < 0.22`), stopping when scrolled past.
- Prompts: a real `<button data-intro-prompt>` centred, Kalam, paper-coloured text with a soft glow, sub-line `click or press Enter`; only rendered from `fadeIn` in `dark` and from `litReady` in `lit`.
- Lock: `data-intro-lock` on `<html>` (CSS `html[data-intro-lock] { overflow: hidden }` in `globals.css`) plus non-passive `wheel`/`touchmove` and scroll-key `keydown` handlers that `preventDefault`, while phase is `lit` or `opening`. Before the first press scrolling is free and moves `sp`, which dispatches `scroll`.
- Sound cues as in the tests; `fire('off')` on unmount.
- Scroll hand-off: `zoomIn = ease(range(sp, 0, 0.2))`; the panel (from sp 0.2) is paper `#f4ead2` with ink text: `I'm Hieu` in Tangerine, `a Software Engineer` in Kalam, the same slide-in transforms; the curtain is paper, not blue; portrait frame corners and border in ink, caption `fig. 00 — portrait` in Kalam. The page background lerps from `#0d0805` to paper over the same range the old code lerped blue to white.
- `data-page-tone='dark'` stays set while `sp < 0.6` (nav hidden anyway); `data-home-intro` unchanged.
- Delete `greeting-canvas.ts`, the `LEGACY` set from Task 1, and remove `greeting.tsx` from `PENDING`.

- [ ] **Step 4: Run, expect PASS**; `npm run typecheck`.

- [ ] **Step 5: Look at it** — `npm run dev`, chrome-devtools at 1440×900: both clicks, the zoom/unroll/Hello, scroll hand-off into the panel and the about card; one skip-by-scroll run. Fix what looks wrong before committing.

- [ ] **Step 6: Commit** — `feat(client): candle, scroll and quill intro with sound and scroll lock`

---

### Task 6: The contact sheet is the footer

**Files:**
- Modify: `client/src/lib/notebook/stages.ts`, `client/src/components/layout/footer.tsx`, `client/src/components/home/contact-cta.tsx`, `client/src/components/home/stay-connected.tsx`
- Test: `client/src/lib/__tests__/notebook.test.ts`, `components/layout/__tests__/footer.test.tsx`, `components/home/__tests__/{contact-cta,stay-connected}.test.tsx`

**Interfaces:**
- Produces: stage `'sheet'` replacing `'contact'` and `'footer'` in `Stage`, `STAGE_SIZE.sheet = { w: 560, h: 700 }`, seed 72, ink `#3f220c`, no paper of its own (the sheet's background is CSS parchment). Composition: tempietto, the gear train, construction lines, one mirror block and the Italian footer notes, all inside 560×700.
- Produces: the footer root is `<footer id="site-contact" aria-labelledby="site-contact-title">`; Task 7's index points at `site-contact`. `StayConnected` keeps `({ id }: { id?: string })`; the footer passes `site-contact-title`.
- `ContactCTA` becomes the sheet's left body (no `Card`, no "or write it here" aside, no live-time row — the time moves to the colophon).

- [ ] **Step 1: Failing tests**

- `notebook.test.ts`: stage list `['exp', 'work', 'stack', 'sheet']`; `sheet` under 500 000 characters of markup; footer notes test moves to `sheet`.
- `footer.test.tsx`: shown on public routes and absent on `/admin`; has `Stay Connected` heading, the lede `Questions, ideas, or just want to talk shop — I read every message.`, the email `mailto:` link, rows `Phone`, `GitHub`, `LinkedIn`, `X`, a `write a letter →` link to `/contact`; bottom strip with `Nguyen Trong Hieu`, the tagline, pages `i. home`, `ii. blog`, `iii. contact` linking `/`, `/blogs`, `/contact`, `iv. projects — soon` as plain text (kept from the current footer), timeline `2022 HANU`, `2025 Avada`, `2026 now`, colophon `© 2026 Nguyen Trong Hieu · made with care · Ha Noi` plus a `<time>`, `↑ back to top` to `#`; no `elsewhere` nav; the drawing `[data-notebook-stage="sheet"]` is inside the right column element (`[data-sheet-art]`), not inside the body or the strip.
- `stay-connected.test.tsx`: five phrases, none Vietnamese.

- [ ] **Step 2: Run, expect FAIL**

- [ ] **Step 3: Implement**

- Layout from `contact-footer.html` (layout A): parchment `#e8d4a8` sheet with vignette; ≥ 860px a two-column grid `minmax(0,1.15fr) minmax(0,.85fr)` with the body left and `[data-sheet-art]` right (the svg `w-full h-auto`, `max-h` of its column, never positioned over the body); the strip full width below, top border in sepia. < 860px one column: body, strip, then the drawing full width; below 480px the drawing is `hidden`.
- Typography: `Stay Connected` Tangerine ~64px desktop / 44px mobile; the email ~28px Kalam; rows as ruled lines (label column in Kalam at 70 % opacity, value, `↗` in sanguine); `write a letter →` an ink-bordered Kalam button, sanguine on hover; name in Tangerine ~56px; everything else Kalam.
- Keep the 30 s Ha Noi clock (now in the colophon).
- Remove the four files from `PENDING`.

- [ ] **Step 4: Run, expect PASS**; `npm run typecheck`.

- [ ] **Step 5: Look at it** at 1440 and 390 on `/blogs` (the sheet is the only thing at the bottom there): nothing overlaps, the email does not overflow at 390.

- [ ] **Step 6: Commit** — `feat(client): one contact sheet as the footer of every public page`

---

### Task 7: Home chapters on paper, and the page-shift sound

**Files:**
- Modify: `client/src/routes/home.tsx`, `client/src/components/home/{chapters,section-index,section-title,about-card,work-reveal,work-grid,tools-card}.tsx`, `client/src/lib/notebook/stages.ts` (exp ink only)
- Test: `routes/__tests__/home.test.tsx`, `components/home/__tests__/{chapters,section-index,section-title,about-card,work-reveal,work-grid,tools-card}.test.tsx`

**Interfaces:**
- Consumes: `getSound().play('shift')` (Task 2); `#site-contact` (Task 6).
- Produces: `SectionIndex` gains `onActiveChange?: (id: string) => void`, called when the active id changes to a different defined id (never for the first activation after mount).

- [ ] **Step 1: Failing tests**

- `home.test.tsx`: no `#chapter-contact`; the index's last item is `06 — contact` and links `#site-contact`; sequence greeting → experience → work → stack.
- `section-index.test.tsx`: `onActiveChange` fires on a change between two items, not on the first activation, not twice for the same id (drive the mocked `IntersectionObserver` as the existing test does).
- `home.test.tsx`: a section change calls `play('shift')` (spy on `getSound()`); throttling itself is the sound module's job (Task 2).
- `section-title.test.tsx`: title text keeps its case (no `uppercase` class), heading uses `font-display`.
- `chapters.test.tsx`: tones are paper shades (`#f4ead2`, `#f1e6cc`, `#eedfbf`, `#e8d4a8`), no dot-grid background image.
- `about-card`, `work-grid`, `tools-card`, `work-reveal`: one assertion each that the old white/blue card classes are gone — the guard covers this once each file leaves `PENDING`; add a per-component test only where a behaviour changes (stats numerals in `font-display`).

- [ ] **Step 2: Run, expect FAIL**

- [ ] **Step 3: Implement**

- `home.tsx`: drop the contact chapter and the `ContactCTA`/`StayConnected` imports; `INDEX` ends with `{ id: 'site-contact', number: '06', label: 'contact' }`; pass `onActiveChange={() => getSound().play('shift')}`.
- `chapters.tsx`: `TONES` become the four paper shades with ink `#3a2410`/`#3f220c`; the fixed background loses the dot grid, keeps the parchment vignette.
- `section-title.tsx` + its CSS: Tangerine, sentence case, ~1.4× today's sizes (`chapter`: `clamp(4.2rem,11vw,8.4rem)`; `group`: `clamp(3.1rem,7vw,4.9rem)`), sanguine underline kept, the number label in Kalam.
- `about-card.tsx`: a paper sheet (`bg-[#f7efdc]`, soft shadow, a paper-clip drawn in CSS/SVG at the top edge, no hairline blue border); tabs and body Kalam; stats numerals Tangerine.
- `work-reveal.tsx`: the canvas word `work.` uses `700 … Tangerine` and ink colours; the blue graphite becomes sepia. `stages.ts` `exp` ink `#3552a8` → `#3a2410`.
- `work-grid.tsx`: project cards as paper notes, images in an ink frame; `tools-card.tsx`: chips as ink-bordered labels, sanguine on hover.
- Notebook art stays in its right-hand space with its mask; below 768px hidden (unchanged).
- Remove these files from `PENDING`.

- [ ] **Step 4: Run, expect PASS**; `npm run typecheck`.

- [ ] **Step 5: Look at it** at 1440 and 390: no drawing under text in any chapter; the section index highlights through to `contact` at the sheet.

- [ ] **Step 6: Commit** — `feat(client): home chapters on paper with script titles and a page-shift sound`

---

### Task 8: Blog, post, contact and 404 pages

**Files:**
- Create: `client/src/components/blog/wax-seal.tsx`
- Modify: `client/src/routes/{blogs,blog-detail,contact,not-found}.tsx`, `client/src/components/blog/{post-card,post-article,post-meta,markdown-content}.tsx`, `client/src/components/layout/page-header.tsx`
- Test: `routes/__tests__/{blogs,blog-detail,contact}.test.tsx`, `components/blog/__tests__/post-card.test.tsx`, new `components/blog/__tests__/wax-seal.test.tsx`

**Interfaces:**
- Produces: `export default function WaxSeal({ className }: { className?: string }): JSX.Element` — an inline SVG sanguine disc with an uneven edge and an `H`, `aria-hidden`.

- [ ] **Step 1: Failing tests**

- `blogs`: heading `The Notebook`; each post is a list item with a date column, a Tangerine title linking `/blogs/<slug>`, the one-line excerpt and tags; a post with a cover shows the image with a `WaxSeal` (no tape element); loading, error-with-retry and empty states still render.
- `blog-detail`: title in `font-display` with the sanguine underline; body prose in Kalam; a code block renders in `pre` (monospace).
- `contact`: same fields, labels and submit behaviour as today; the form sits on paper (no `Card`).
- `not-found`: one handwritten line and a `back home` link to `/`.

- [ ] **Step 2: Run, expect FAIL**

- [ ] **Step 3: Implement** from `blog.html` (left column): entries separated by ruled sepia lines; cover pictures with a deckle edge (`clip-path` polygon with slight jitter, or an SVG mask) and the seal at the top-left corner; post page `prose` overridden to Kalam body, Tangerine `h1`–`h3`, sanguine links, images framed like the list's pictures; contact form fields as ruled lines on paper; 404 a blank page with one line. Remove these files from `PENDING`.

- [ ] **Step 4: Run, expect PASS**; `npm run typecheck`.

- [ ] **Step 5: Commit** — `feat(client): notebook blog list, post, contact and 404 pages`

---

### Task 9: Docs, owner checklist, full verification, preview

**Files:**
- Modify: `.impeccable.md`, `CHANGELOG.md`, `client/src/__tests__/notebook-look.test.ts`
- Create: `docs/superpowers/plans/2026-12-19-notebook-site-owner-checklist.md`

- [ ] **Step 1: Close the guard** — add `it('every public source is restyled', () => expect([...PENDING]).toEqual([]))`; run it; fix any file still listed.

- [ ] **Step 2: Docs**

- `.impeccable.md`: aesthetic direction "a Renaissance notebook by candlelight", the type rules (Tangerine display, Kalam reading, monospace code, IM Fell for Italian notes only), the colour tokens, "a drawing never sits on text".
- `CHANGELOG.md`: this round's changes; for each sound, the file's source URL, author and licence, or "synthesised with Web Audio".
- Owner checklist: every stored field to rewrite in `/admin` as English without diacritics — `site/intro` (each slide's label, body, stats), each project in `/api/projects` (title, summary, tags), each post (title, excerpt, body, tags). Fetch the live lists (`curl` the public API the client calls, `lib/api.ts` has the base URL) and list each item by name with the fields that currently contain Vietnamese diacritics.

- [ ] **Step 3: Full verification**

Run: `npm run typecheck && npm run test:client && npm run build:client`
Expected: all pass; note the test count.

- [ ] **Step 4: Browser check** (`npm run dev`, chrome-devtools) at 1440×900 and 390×844: intro both clicks, skip by scroll, reduced motion (emulate), sound toggle in intro and nav; blog list and a post; the contact sheet on home and on a blog page; `/contact`; a 404; `/admin` shows paper and Kalam with no sheet. Tune volumes by ear. Fix and re-run Step 3 if anything changes.

- [ ] **Step 5: Final review** — dispatch one reviewer (opus) over `git diff e6c2102..HEAD` against the spec; apply real findings with superpowers:receiving-code-review; re-run Step 3.

- [ ] **Step 6: Commit and push the preview branch**

```bash
git add .impeccable.md CHANGELOG.md docs client/src/__tests__
git commit -m "docs: notebook site design rules, changelog and owner admin checklist"
git push origin master-2
```

Report the Vercel preview URL and the owner checklist to the owner. Production waits for their approval.
