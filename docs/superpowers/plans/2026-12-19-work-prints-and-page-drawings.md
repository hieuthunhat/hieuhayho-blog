# Work prints, plain paper everywhere, page drawings: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Work section writes "work." in ink with the intro's quill and pins project photos beside it with wax; every page is plain paper; blog list, post, contact and 404 get their own self-drawing notebook art.

**Architecture:** Pull the Hello handwriting (smoothing, arc-length slicing, ink pen, quill) out of `hello.ts`/`candle-scene.ts` into shared `lib/notebook` modules so Work can reuse them. Work's canvas draws only the word and the quill; prints are DOM (`<img>` + `WaxSeal`) driven by the same scroll progress. Plain paper becomes the `:root` default. New drawings are new `Stage`s composed with the existing `Pen`.

**Tech Stack:** React 18 + TypeScript, Tailwind v4, Vitest + Testing Library, canvas 2D, SVG.

**Spec:** `docs/superpowers/specs/2026-12-19-work-prints-and-page-drawings-design.md`

## Global Constraints

- Branch `master-2` only; push for a preview; production waits for the owner.
- `npm run typecheck`, `npm run test:client`, `npm run build:client` (repo root) pass after every task.
- No drawing or print over text, links or form fields at any width.
- No letter filled with an image; the word must look written (stroke by stroke), not masked.
- `prefers-reduced-motion`: drawings complete, word written, nothing animates.
- Drawings deterministic (same seed → same markup).
- Visible copy English; decorative notes Italian in `lib/notebook/italian.ts`.
- Leave the uncommitted `decisions.md` and untracked HANDOFF*/lock files alone.
- CHANGELOG `[Unreleased]` line in the change that ships each user-visible part.

## Review Focus

1. Fewer than four photos (no projects, API down, no carried About photo): prints count drops, no empty frame, layout still clear of the word.
2. Narrow phone (360px) and short screen (680px stage minimum): prints never cover the word, the labels or the experience rows.
3. Leaving `/` mid-scroll and coming back: the About photo that was hidden for the carry is visible again; no canvas or listener left behind.
4. Broken image URL: the print hides (no broken-image icon) and its seal goes with it.
5. Admin pages after the paper change: tables, forms and editor show no tiled texture, same legibility as before.

---

### Task 1: Shared handwriting: script, ink pen and quill

**Files:**
- Create: `client/src/lib/notebook/script.ts`, `client/src/lib/notebook/pen-ink.ts`, `client/src/lib/notebook/work-word.ts`
- Modify: `client/src/lib/notebook/hello.ts` (use `script.ts`), `client/src/components/home/candle-scene.ts` (import `drawInk`, `drawQuill`, `IRON_GALL` from `pen-ink.ts`; delete local copies)
- Test: `client/src/lib/notebook/__tests__/script.test.ts`, `client/src/lib/notebook/__tests__/work-word.test.ts`

**Interfaces:**
- Produces:
  - `script.ts`: `type Pt = [x: number, y: number]`; `smooth(points: Pt[]): Pt[]`; `makeScript(control: Pt[][]): { strokes: ReadonlyArray<ReadonlyArray<Pt>>; slice(k: number): Pt[][] }` (slice = today's `strokeSlice` semantics: k∈[0,1] of total arc length, last point is the nib, k ≤ 0 → []).
  - `hello.ts` keeps exporting `Pt`, `HELLO_STROKES`, `strokeSlice` (now `makeScript(CONTROL)`).
  - `work-word.ts`: `WORK_STROKES`, `workSlice(k: number): Pt[][]`, `WORK_ASPECT: number` (box width / height). Unit box like Hello: x 0..1, y 0..1, baseline 0.72. Strokes in order w, o, r, k, then the full stop as a short tight loop (last stroke).
  - `pen-ink.ts`: `IRON_GALL = '#33210f'`; `drawInk(c: CanvasRenderingContext2D, strokes: Pt[][], box: {x:number;y:number;w:number;h:number}, ink?: string): void` (body = today's `drawHello` with `box` passed in); `drawQuill(c, x, y, angle, len): void` (moved verbatim).

- [ ] **Step 1: Write failing tests**
  - `script.test.ts`: `makeScript([[[0,0],[1,0]],[[0,1],[1,1]]])` → `slice(0)` is `[]`; `slice(1)` deep-equals `strokes`; `slice(0.25)` has 1 stroke whose last point x ≈ 0.5 (±0.02); total points of `slice(k)` non-decreasing for k = 0.1…1.
  - `work-word.test.ts`: `WORK_STROKES.length === 5`; every point within [0,1]²; `workSlice(1).at(-1)` is the full-stop loop whose points all have x > 0.9; `WORK_ASPECT` between 2.4 and 3.6; `workSlice(0.5)` ends inside the `o`/`r` region (last point x between 0.25 and 0.75).
- [ ] **Step 2:** Run `npx vitest run client/src/lib/notebook` → FAIL (modules missing).
- [ ] **Step 3:** Implement the three modules; hand-place `WORK_CONTROL` in the copperplate hand of Hello (w: two pointed valleys with an entry hook; o: an oval with a small top loop joining onward; r: shoulder and a little flag; k: tall loop ascender, then the arm and leg; dot: a 6-point loop at the baseline right of k). Refactor `hello.ts` and `candle-scene.ts` to the shared modules with no behaviour change.
- [ ] **Step 4:** Run `npm run typecheck && npx vitest run client/src/lib/notebook client/src/components/home/__tests__/candle-scene.test.ts client/src/components/home/__tests__/greeting.test.tsx` → PASS.
- [ ] **Step 5:** Commit `refactor(client): shared handwriting (script, ink pen, quill) and the work. strokes`.

### Task 2: Plain paper on every page

**Files:**
- Modify: `client/src/globals.css` (lines 17–48: move the `html[data-page='home']` paper vars into `:root` and `@theme --color-paper: #f2e5ca`; update comments; keep admin guards `html:not([data-area='admin'])`), `client/src/components/layout/footer.tsx:50` (home-only classes become the only classes: `border-t border-sepia/20`, no `bg-parchment`, no gradient, no inset shadow), `client/public/textures/README.md`, `CHANGELOG.md` (rewrite the "Other pages keep the old-paper scan" sentence; old-paper entry becomes removed)
- Delete: `client/public/textures/old-paper.jpg`
- Test: `client/src/components/layout/__tests__/footer.test.tsx`

**Interfaces:** none new. Admin keeps `--background` from the theme vars (set it to the new paper colour where `--background` is defined in `globals.css`).

- [ ] **Step 1:** Add test `footer is the same plain sheet on every page`: render footer with no `data-page` on `<html>`; footer `className` contains neither `bg-parchment` nor `shadow-[inset`, and contains `border-t`.
- [ ] **Step 2:** Run it → FAIL.
- [ ] **Step 3:** Make the CSS and footer changes; `grep -rn "old-paper\|bg-parchment\|--color-parchment" client/src` returns only intentional hits (none in public pages).
- [ ] **Step 4:** Run `npm run test:client` → PASS (update any test asserting the home-only footer classes to the new always-on classes).
- [ ] **Step 5:** Commit `feat(client): plain paper on every page`.

### Task 3: Work section: ink word, quill, sealed prints

**Files:**
- Create: `client/src/components/home/work-prints.tsx`
- Modify: `client/src/components/home/work-reveal.tsx`, `client/src/components/home/notebook-art.tsx`
- Test: `client/src/components/home/__tests__/work-reveal.test.tsx`, `client/src/components/home/__tests__/notebook-art.test.tsx`

**Interfaces:**
- Consumes: `workSlice`, `WORK_STROKES`, `WORK_ASPECT` (Task 1); `drawInk`, `drawQuill`, `IRON_GALL` (Task 1); `WaxSeal` (`components/blog/wax-seal.tsx`).
- Produces:
  - `printImages(carried: string | null, projects: Project[], slides: IntroSlide[]): PrintItem[]` in `work-reveal.tsx`, replacing `letterImages`. `type PrintItem = { src: string; label: string; carried: boolean }`. Order: carried first (if any), then work-project images, then slides reversed; no repeats; max 4; no nulls. Label: `NN · Project name` for a work project (NN = 1-based index among work projects, zero-padded), `— · <slideLetterNames[label] ?? label>` for a slide, `— · About` for a carried photo that matches neither.
  - `WorkPrints({ items, progress, layout }: { items: PrintItem[]; progress: number | null; layout: 'stage' | 'static' })` in `work-prints.tsx`: renders `<ul data-work-prints>` of `<li data-print>` with `<img alt={project or slide name} loading="lazy">`, a `WaxSeal`, and a `<p>` label. `progress === null` → all shown, no transforms (static). Each `img` `onError` hides its `li`.
  - `NotebookArt` gets optional `drawn?: boolean`: when defined it decides `data-drawn` instead of `useInView`.

Timeline (p = section scroll progress, same 300svh section): carry overlay as today for p < 0.06, its target is now print 1's rect instead of the word box; word written over p ∈ [0.06, 0.30] (`workSlice(range(p, 0.06, 0.30))`); quill moves from off-stage right to the nib during [0.04, 0.08], follows the nib, lifts and leaves over [0.30, 0.36]; print i (i ≥ 1) drops in over `[0.08 + i·0.05, 0.14 + i·0.05]` (from 24px above, opacity 0 → its tilt, opacity 1), seal pressed (scale 1.3 → 1) over the last third of that window; word shrinks over [0.30, 0.52] exactly as now; prints lift away (−40px, opacity → 0) over [0.30, 0.44]; exp art `drawn` turns true at p ≥ 0.52; rows keep 0.46+.

Placement on stage: word box centred as now (height from `WORK_ASPECT`); desktop (≥ 720px) prints at the four corners around the word box, each ~22% of stage width max 260px, tilts −4°, 3°, −2°, 5°; mobile two above and two below, ~40% width. Prints positioned by the effect from the same `box` the canvas uses, so they never overlap it.

- [ ] **Step 1: Failing tests** in `work-reveal.test.tsx` (replace both `letterImages` tests):
  - `printImages puts the carried photo first and never repeats`: `printImages('/projects/aov-post-purchase-upsell.jpg', seedProjects, defaultIntro.slides).map(i => i.src)` equals `['/projects/aov-post-purchase-upsell.jpg', '/projects/aov-checkout-upsell.jpg', '/projects/avada-shop-sim.jpg', '/intro/reading.jpg']`; first item `carried: true`.
  - `printImages drops what is missing`: `printImages(null, [], [])` is `[]`; with the old repeat fixture → srcs `['carry', 'unique']`.
  - `labels a print with the project number and name`: second item's label matches `/^\d\d · /` and contains the project's `name`.
  - `static view pins every print with a wax seal`: reduced motion → `[data-work-prints] li` count = number of items, each has `[data-testid="wax-seal"]` and an `img` with non-empty `alt`.
  - `a broken print hides itself`: fire `error` on the first `img` → its `li` not visible.
  - `the section shows the page paper`: `section#work` className has no `bg-background`.
  - `the exp drawing waits for the prints`: animated view → `svg.notebook-art` has no `data-drawn` at progress 0.
  - Keep the existing rows/HANU/static-art/xl tests.
  - `notebook-art.test.tsx`: `drawn={false}` with IntersectionObserver absent → no `data-drawn`; `drawn` → `data-drawn`.
- [ ] **Step 2:** Run `npx vitest run client/src/components/home/__tests__/work-reveal.test.tsx client/src/components/home/__tests__/notebook-art.test.tsx` → FAIL.
- [ ] **Step 3:** Implement `NotebookArt.drawn`, `work-prints.tsx`, and rewrite `work-reveal.tsx`'s draw loop: remove `cover`, the scratch canvas and per-letter image compositing; canvas draws `drawInk(ctx, workSlice(k), box)` then the quill (scaled to `box.h`), then the shrink transform as today; static view renders the heading as a canvas-free `<svg>` of the full `WORK_STROKES` polylines (stroke `IRON_GALL`) with the `h2` text kept as `sr-only`. Drop `bg-background` from the section.
- [ ] **Step 4:** Run tests → PASS; `npm run typecheck`.
- [ ] **Step 5:** Commit `feat(client): work. written by the quill, project photos pinned with wax`.

### Task 4: Chapter 04: sealed photos, drawing clear of the cards

**Files:**
- Modify: `client/src/components/home/work-grid.tsx` (photo wrapped in `relative` figure with `<WaxSeal className="absolute -left-3 -top-3 size-10" />`), `client/src/components/home/chapters.tsx` (art placement for chapters whose content is a grid)
- Test: `client/src/components/home/__tests__/work-grid.test.tsx`, `client/src/components/home/__tests__/chapters.test.tsx`

**Interfaces:** `Chapter` gets optional `artPlacement?: 'behind' | 'band'` (default `'behind'`, today's behaviour); `'band'` renders the `NotebookArt` in flow between the header and the content, `w-full max-w-[1200px] ml-auto`, `max-md:hidden`, no mask. `routes/home.tsx` sets `artPlacement: 'band'` on the work chapter.

- [ ] **Step 1:** Tests: `each project photo is pinned with a wax seal` (every card `img` has a sibling `[data-testid="wax-seal"]`); `a band drawing sits between the header and the content, not behind it` (chapter with `artPlacement: 'band'`: the svg's `nextElementSibling` is the content wrapper and its class has no `-z-10`).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npx vitest run client/src/components/home` → PASS.
- [ ] **Step 5:** Commit `feat(client): chapter 04 photos sealed in wax, its drawing above the cards`.

### Task 5: New drawings on blog, post, contact and 404

**Files:**
- Modify: `client/src/lib/notebook/stages.ts` (Stage union, `STAGE_SIZE`, `SEED`, `PAGE`, `COMPOSE`), `client/src/lib/notebook/draw.ts` (new `Pen` primitives as needed), `client/src/lib/notebook/italian.ts` (new `NOTES` keys), `client/src/routes/blogs.tsx`, `client/src/components/blog/post-article.tsx`, `client/src/routes/contact.tsx`, `client/src/routes/not-found.tsx`, `CHANGELOG.md`
- Test: `client/src/lib/notebook/__tests__/stages.test.ts` (create if absent), `client/src/routes/__tests__/{blogs,contact,not-found,blog-detail}.test.tsx`

**Interfaces:**
- `Stage = 'exp' | 'work' | 'stack' | 'sheet' | 'quill' | 'quillRest' | 'compass' | 'labyrinth'`.
- Sizes: `quill` 560×420, `quillRest` 600×160, `compass` 520×560, `labyrinth` 600×600. Seeds 85, 91, 103, 117. Ink `#3a2410`.
- Content: `quill` = inkwell (construction circle, hatched body, sanguine wash) with a quill standing in it, note `NOTES.inkwell`; `quillRest` = the quill lying on a short rule; `compass` = open dividers with construction arc, and a folded envelope sealed with a sanguine wax disc, notes `NOTES.dividers`, `NOTES.letter`; `labyrinth` = square maze of concentric walls with a drawn path that ends in a dead end marked by a small cross and `NOTES.deadEnd`.
- Placement (all via `<NotebookArt stage=... />`, `aria-hidden`):
  - `blogs.tsx`: header row becomes `md:grid md:grid-cols-[1fr_220px]`, art in the right cell, `max-md:hidden`.
  - `post-article.tsx`: after `MarkdownContent`, `quillRest` centred, `mx-auto mt-12 w-full max-w-[360px]`.
  - `contact.tsx`: section widens to `max-w-5xl lg:grid lg:grid-cols-[minmax(0,42rem)_1fr] lg:gap-12`; art in the right column `max-lg:mx-auto max-lg:mb-6 max-lg:w-40 max-lg:order-first`.
  - `not-found.tsx`: `labyrinth` above the line, `w-full max-w-[320px]`.

- [ ] **Step 1:** Tests: `stages.test.ts` — for each new stage, drawing twice into fresh svgs gives identical `innerHTML`, and it has ≥ 1 `.ln` and ≥ 1 `text`; viewBox equals `STAGE_SIZE`. Route tests: each page renders `svg[data-notebook-stage="<stage>"]` with `aria-hidden="true"`; contact form fields still reachable by label.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement stages, primitives, notes and placements.
- [ ] **Step 4:** `npm run typecheck && npm run test:client` → PASS.
- [ ] **Step 5:** Commit `feat(client): notebook drawings on the blog, post, contact and 404 pages`.

### Task 6: Verify in the browser, ship to preview

- [ ] **Step 1:** `npm run typecheck && npm run test:client && npm run build:client` → all pass.
- [ ] **Step 2:** Dev server (:5174), own Chrome tab: home `/#work` at 1440 and 390 wide, scrolled through p = 0, 0.15, 0.3, 0.5, 0.8 (screenshots); reduced-motion emulation; `/blogs`, a post, `/contact`, `/does-not-exist`, `/admin` login screen. Check every Review Focus line.
- [ ] **Step 3:** CHANGELOG lines present; commit any fixes.
- [ ] **Step 4:** `git push origin master-2`; get the preview URL with `vercel ls` (alias `…-git-master-2-…`).
