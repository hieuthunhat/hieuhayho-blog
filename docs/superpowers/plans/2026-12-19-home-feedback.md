# Home feedback round Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the owner's 2026-12-19 home feedback: boot Vie/Eng choice, portrait frame, richer about copy, faster tabs, display titles, stack links, cycling "Stay Connected", the Leonardo-notebook journey and the notebook footer.

**Architecture:** Client-only. A procedural SVG engine in `client/src/lib/notebook/` (ported from the approved mockup `.superpowers/brainstorm/27724-1797629255/content/journey-v2.html`) builds decorative drawings per stage; `NotebookArt` mounts them behind chapters and the footer. Copy lives in `client/src/content/`.

**Tech Stack:** Vite + React 18 + TS, Tailwind v4, vitest + Testing Library, `@fontsource/*`.

**Spec:** `docs/superpowers/specs/2026-12-19-home-feedback-design.md`

## Global Constraints

- All site copy English; only the greeting word switches (`xin chào` / `hello`). Decorative notebook text is Italian, `aria-hidden`.
- Every changed animated piece has a reduced-motion state that shows the final result.
- No API/type changes; intro bodies stay strings (`- ` lines = bullets).
- Fonts: Cormorant Garamond (titles), Dancing Script (handwriting, Stay Connected), Italianno (name), IM Fell English (Italian decoration only).
- Ink/paper values per stage exactly as the spec's journey table.
- Commit after each task; production push only after the owner approves the preview.

## Review Focus

- A keyboard-only visitor at the boot screen: `V`/`E` and Tab+Enter must pick a language; any key before 100% does nothing. (Task 1)
- A visitor who scrolls before choosing: boot skipped, no sound, word `xin chào`. (Task 1)
- `IntersectionObserver` missing (old browsers, jsdom): titles, art and the cycling title must render in their final state. (Tasks 4, 6)
- Narrow screens (< 860px): footer links stay real, readable, tappable links in one column. (Task 7)
- Reduced motion: Stay Connected static English, notebook art fully drawn without transition. (Task 6)

---

### Task 1: Boot waits for 100%, then offers Vie / Eng

**Files:**
- Modify: `client/src/lib/boot-sound.ts` (`bootSession`), `client/src/components/home/greeting.tsx`, `client/src/components/home/greeting-canvas.ts` (accent effect when the word has no `à`)
- Test: `client/src/components/home/__tests__/greeting.test.tsx`

**Interfaces:**
- Produces: `bootSession: { done: boolean; lang: 'vi' | 'en' }` (default `'vi'`); `GREETING_WORDS = { vi: 'xin chào', en: 'hello' } as const` exported from `greeting.tsx`.

- [ ] **Step 1: Update tests.** Replace `'fills the boot bar, waits for any key…'` with `'fills the boot bar, then offers Vie and Eng; Eng plays the sound and draws hello'` (after BOOT_FILL: buttons `Vie`/`Eng` visible, no "press any key"; click `Eng` → `play` called once, `bootSession.lang === 'en'`, h1 name starts with `hello —`). Replace `'a press while the bar is still filling goes straight on at 100%'` with `'ignores presses before the bar is full'` (pointerdown + keydown `v` mid-fill → `play` not called, buttons appear at 100%). Add `'picks a language with the V and E keys'` and `'scrolling before choosing skips the boot with xin chào'`.
- [ ] **Step 2: Run** `cd client && npx vitest run src/components/home/__tests__/greeting.test.tsx` — expect the new tests to FAIL.
- [ ] **Step 3: Implement.** Press listener only acts while `waiting`; it handles `v`/`e` keys; other keys/pointers ignored. Buttons `Vie`/`Eng` (type=button, `←`/`→` move focus) call `choose(lang)`: set `bootSession.lang`, `pressed.current = true`, `sound.play()`, `setWaiting(false)`. Canvas renderer is created with `GREETING_WORDS[bootSession.lang]` when booting ends (recreate if the word differs). Static fallback and h1 use the chosen word. Greeting canvas: guard the `à` accent branch when `indexOf('à') < 0`.
- [ ] **Step 4: Run** the greeting test file — PASS.
- [ ] **Step 5: Commit** `feat(client): boot waits for 100% and offers Vie or Eng`.

### Task 2: Portrait frame on the greeting panel

**Files:** Modify `client/src/components/home/greeting.tsx`, `client/src/content/default-intro.ts`; Test `greeting.test.tsx`.

**Interfaces:** Produces `GREETING_PORTRAIT: string | null = null` in `default-intro.ts`.

- [ ] **Step 1: Test** `'shows a portrait frame with a placeholder until a photo is set'`: overlay contains `[data-greeting-portrait]` with text `fig. 00 — portrait` and no `img`.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** inside the `aria-hidden` overlay: absolute `right-[7vw] top-[12%] w-[clamp(120px,20vw,340px)] aspect-[4/5]`, 1px `white/45` frame, 8px gap, inner well `rounded-[18px]` with a diagonal hatch background when no photo, `<img object-cover>` when `GREETING_PORTRAIT` is set, four corner ticks, mono caption. Transform follows `in1` (slides in from the right) and opacity follows the overlay.
- [ ] **Step 4: Run** — PASS. **Step 5: Commit** `feat(client): portrait frame on the greeting panel`.

### Task 3: About copy, bullets, HANU sync, faster tabs

**Files:** Modify `client/src/content/default-intro.ts`, `client/src/content/experience.ts`, `client/src/components/home/about-card.tsx` (`Body`, transition timings), `client/src/components/home/greeting.tsx` (`select`, stretch); Test `about-card.test.tsx`, `greeting.test.tsx`, `work-reveal.test.tsx`.

- [ ] **Step 1: Tests.** about-card: `'renders - lines as a bullet list after a bold lead'` (body `'Lead here.\n\n- one\n- two'` → `strong` "Lead here.", `listitem`s "one","two"). experience: `'keeps the HANU row in step with the study slide'` (HANU `line` and `points` each appear verbatim in `defaultIntro.slides[1].body`). greeting: `'a clicked tab jumps instead of smooth scrolling'` (`scrollTo` called with `behavior: 'instant'`); update `'splits the remaining scroll evenly into slides'` for 90svh per slide.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement.** Copy verbatim from the spec (about me, study, hobby; HANU `line` = first study bullet, `points` = the other two). `Body`: a paragraph whose every line starts with `- ` renders `<ul className="list-disc pl-5 space-y-1 marker:text-primary">`. Timings: total 720 → 420, out 170 → 110, in 340 → 220, caption 450 → 260 (single constants at the top). Stretch `coarse ? 70 : 90` svh. `select` uses `behavior: 'instant'`.
- [ ] **Step 4: Run** about-card, greeting, work-reveal tests — PASS.
- [ ] **Step 5: Commit** `feat(client): fuller about copy, bullet slides, instant tab switching`.

### Task 4: Fonts and display section titles

**Files:** Modify `client/package.json` (add `@fontsource/cormorant-garamond`, `@fontsource/dancing-script`, `@fontsource/italianno`, `@fontsource/im-fell-english`), `client/src/globals.css` (imports for the weights used; tokens `--font-display`, `--font-hand`, `--font-name`, `--font-fell`; `--color-sanguine: #a8462a`), Create `client/src/components/home/section-title.tsx`; Modify `work-grid.tsx`, `chapters.tsx`; Test `work-grid.test.tsx`, `chapters.test.tsx`, Create `__tests__/section-title.test.tsx`.

**Interfaces:** Produces `SectionTitle({ id, number?, title, lede?, size: 'group' | 'chapter', as?: 'h2' | 'h3' })` and `useInView(ref): boolean` moved to `client/src/lib/use-in-view.ts` (true immediately without IntersectionObserver).

- [ ] **Step 1: Tests.** section-title: heading has accessible name = title; `data-drawn` set without IntersectionObserver. work-grid: group headings still named `highlight projects` / `personal projects` (CSS uppercases); groups separated by a `[data-group-divider]`.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** per spec (uppercase via CSS, `.14em` tracking, clip-path reveal 1.2s, sanguine SVG underline draws after; reduced motion → final). Work groups: title + lede under it, `mt-24` and the divider between. Chapters: titled chapters render `SectionTitle size="chapter"`.
- [ ] **Step 4: Run** focused tests + `npm run typecheck` — PASS.
- [ ] **Step 5: Commit** `feat(client): uppercase display titles with an ink reveal`.

### Task 5: Stack chips link out

**Files:** Modify `client/src/content/stack.ts`, `client/src/components/home/tools-card.tsx`; Test `tools-card.test.tsx`.

**Interfaces:** `stack: { area: string; tools: { name: string; href: string }[] }[]`.

- [ ] **Step 1: Test** `'links every tool to its site in a new tab'`: each chip is a `link` named after the tool with the spec URL, `target="_blank"`, `rel="noreferrer"`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** with the spec's URLs; verify each with `curl -sIL -o /dev/null -w '%{http_code}'` (expect 200). **Step 4: Run** — PASS. **Step 5: Commit** `feat(client): stack chips link to each tool`.

### Task 6: Notebook engine, journey tones, Stay Connected

**Files:** Create `client/src/lib/notebook/{rng.ts,draw.ts,stages.ts,italian.ts}`, `client/src/components/home/notebook-art.tsx`, `client/src/components/home/stay-connected.tsx`; Modify `chapters.tsx` (tones `vellum | ivory | parchment`, optional `art` and `titleNode`), `routes/home.tsx`, `contact-cta.tsx` (ink on parchment), `work-reveal.tsx` (experience construction art); Test `__tests__/notebook-art.test.tsx`, `__tests__/stay-connected.test.tsx`, `chapters.test.tsx`, `contact-cta.test.tsx`, `lib/__tests__/notebook.test.ts`.

**Interfaces:**
- `type Stage = 'exp' | 'work' | 'stack' | 'contact' | 'footer'`
- `drawStage(svg: SVGSVGElement, stage: Stage): void` (deterministic: same seed → same markup)
- `NotebookArt({ stage, className? })` — `aria-hidden` svg, `data-drawn` after first view.
- `StayConnected()` — `h2` named "Stay Connected".

- [ ] **Step 1: Tests.** notebook: `drawStage` twice into two svgs gives identical `innerHTML`; footer stage contains the Italian note `pondo che move ogni cosa`. notebook-art: svg `aria-hidden="true"`, drawn without IntersectionObserver. stay-connected: heading name "Stay Connected"; with fake timers the visible phrase advances to `Restiamo in contatto` after 2600ms; reduced motion shows only "Stay Connected" and never advances. chapters: the night-tone test becomes "no chapter sets the dark page tone"; contact chapter has no dark tone.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** by porting the mockup engine (`begin/finish/hatch/gear/construction/tempietto/block/bg/sang`, the `BANDS` compositions and `drawFooter` without the owner text) to TS; per-instance id prefix for defs. Draw-in CSS (classes `ln`, `h`, `s`, `fade`, `c0`) in `globals.css` under `[data-drawn]`. Section art hidden below 768px. Tones: work `vellum #f8f1e1`, stack `ivory #f1e3c2`, contact `parchment #e8d4a8`, dots fade out. ContactCTA colours move to ink/sanguine.
- [ ] **Step 4: Run** focused tests + typecheck — PASS.
- [ ] **Step 5: Commit** `feat(client): notebook journey across the home chapters`.

### Task 7: Notebook footer

**Files:** Modify `client/src/components/layout/footer.tsx`; Test `components/layout/__tests__/footer.test.tsx`.

- [ ] **Step 1: Tests.** Keep link tests (home, blog, contact, projects not a link, profiles only in elsewhere, Email mailto); add `'shows the owner name and back to top'` and `'draws the notebook sheet behind the info'` (`[data-notebook-stage="footer"]` present, `aria-hidden`). Drop the logo-mark test (the sheet replaces the logo row).
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** per spec: `NotebookArt stage="footer"` as the sheet; HTML overlay in `--font-hand`/`--font-name` at mockup positions for ≥ 860px (`aspect-[3/2]` container, percentage positions), one-column flow below; live Hà Nội time in the colophon.
- [ ] **Step 4: Run** — PASS. **Step 5: Commit** `feat(client): notebook-page footer`.

### Task 8: Docs, full verification, preview

- [ ] **Step 1:** Update `.impeccable.md` (spec's design-rules section) and `CHANGELOG.md`.
- [ ] **Step 2:** `npm run typecheck && npm run test:client && npm run build:client` — all pass.
- [ ] **Step 3:** Browser check (`npm run dev:client`): boot choice, portrait frame, tabs, titles, chapter art drawing in, Stay Connected cycling, footer at 1440px and 390px; screenshots.
- [ ] **Step 4:** Commit docs; push the branch for a Vercel preview; report the preview URL. Production only after approval.
