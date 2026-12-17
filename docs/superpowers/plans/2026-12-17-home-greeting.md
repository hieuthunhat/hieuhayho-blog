# Home greeting and scroll opening — implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Each Wave 1 task is self-contained, owns a disjoint set of files, and can run in its own worktree (the `orca-work` skill hands one task to one Codex worker).

**Goal:** Replace the home page's hero intro with the approved v13 scroll sequence. It runs greeting → panel → about card → "work." → experience. After it come master's project list, the stack chapter, the contact chapter and a detailed footer.

**Architecture:** Two full-bleed sticky stages (`greeting.tsx` for `s1`, `work-reveal.tsx` for `s2`) are driven by one shared scroll-progress hook. `Chapters` follows with three chapters. A frozen foundation (Wave 0) fixes every shared name and prop, so the Wave 1 tasks never touch the same file. Wave 2 composes the page and deletes the old hero.

**Tech Stack:** Vite + React 18 + TypeScript, Tailwind v4, vitest + Testing Library (jsdom), Koa + Firestore emulator for the intro API. No new dependencies.

**Spec:** [`docs/superpowers/specs/2026-12-17-home-greeting-design.md`](../specs/2026-12-17-home-greeting-design.md). Read its "Architecture and contracts" section before any task.
**Prototype:** `.superpowers/sdd/2026-12-17-admin-intro/greeting-proto/v13.html` is the visual source of truth: match timings, easing and layout by eye. Its `S1` block (`drawGreeting`, `blueprint`, `frame`, `setSlide`, `scrollSlides`, `countUp`) and its `S2` block (`cover`, `frame`) are the reference for Tasks 2–4.

## Global Constraints

- No animation or canvas library. Use `requestAnimationFrame`, sticky stages and `getBoundingClientRect` only.
- `client/` never imports `server/`. Shared types change in both `client/src/lib/types.ts` and `server/src/types.ts`.
- All client HTTP goes through `client/src/lib/api.ts`. Components never call `fetch` directly.
- `prefers-reduced-motion: reduce`: no sticky stages, no canvas animation, every final state rendered, counters at final values, slides as click-through tabs.
- 390×844: no horizontal overflow (`document.documentElement.scrollWidth <= innerWidth`). "xin / chào." breaks onto two lines. Sticky stages use about 100svh per slide on touch.
- Copy is fixed by the spec. Use it verbatim: group titles "highlight projects" / "personal projects", their two descriptions, the stack lede "What I actually ship with — counted from the projects above.", the contact lede "Questions, ideas, or just want to talk shop — I read every message.", and the footer strings.
- Section ids are `xin-chao`, `about`, `work`, `chapter-work`, `chapter-stack`, `chapter-contact`.
- Every task ends with `cd client && npx vitest run <its tests>` green and `npm run typecheck` green at the repo root.

## Review Focus

1. **An intro with one slide, or slides with no image.** The carry has no source, so the letters must still fill (blue blocks) and nothing should throw. Task 4 test: `renders letters without a carry source`.
2. **Projects API fails or returns `[]`.** WorkGrid, ToolsCard and WorkReveal all fall back to `seedProjects`, and only one request is made. Foundation test: `shares one request and falls back to seed on error`.
3. **Reduced motion.** The page has to stay readable top to bottom with no sticky height and no canvas. Tasks 2, 3 and 4 each test `reduced motion renders the final state`.
4. **Stat values that are not plain numbers** ("~5,000", "2022", "24/7"). Count-up must keep the prefix and suffix, scramble years, and show non-matching values as they are. Task 3 test: `parseStat`.
5. **Leaving and returning to `/`.** `data-layout` and `data-page-tone` must be cleared on other routes. Otherwise `/blogs` would lose its container or keep a dark nav. Task 9 tests: `marks home full-bleed` and `greeting clears page tone on unmount` (Task 2).

---

## Step 0 — before any worker starts (the user's go)

Workers branch from a commit, but the intro feature and `/contact` links are still uncommitted on `master-2`. Ask the user to commit before dispatching. Split it into three commits: intro feature; contact links; spec and plan. Nothing in Wave 1 can start until this is done.

## Wave 0 — foundation (one worker, then frozen)

### Task 0: shared hooks, data hooks, about-card stub

**Files:**

- Create: `client/src/lib/scroll-stage.ts`
- Create: `client/src/lib/use-intro.ts`
- Create: `client/src/lib/use-projects.ts`
- Create: `client/src/components/home/about-card.tsx` (stub)
- Create: `client/src/lib/hanoi-time.ts`
- Test: `client/src/lib/__tests__/scroll-stage.test.ts`, `client/src/lib/__tests__/use-projects.test.tsx`, `client/src/lib/__tests__/hanoi-time.test.ts`

**Interfaces — Produces (frozen after this task):**

```ts
// scroll-stage.ts
export const clamp: (v: number, lo?: number, hi?: number) => number; // defaults 0, 1
export const lerp: (a: number, b: number, t: number) => number;
export const ease: (t: number) => number;                             // easeInOutCubic
export const range: (p: number, a: number, b: number) => number;     // clamp((p - a) / (b - a))
export function useScrollProgress(ref: React.RefObject<HTMLElement | null>): number;
export function usePrefersReducedMotion(): boolean;

// use-intro.ts
export function useIntro(): IntroInput | null;    // saved intro ?? defaultIntro; defaultIntro on error

// use-projects.ts
export function useProjects(): Project[] | null;  // null while loading
export function resetProjectsCache(): void;       // tests only

// hanoi-time.ts — used by contact (Task 7) and footer (Task 8)
export function hanoiTime(d: Date): string;     // 'HH:MM', 24h, Asia/Ho_Chi_Minh

// about-card.tsx
export type AboutCardProps = {
  intro: IntroInput;
  active: number;
  onSelect: (i: number) => void;
  railProgress: number;
  revealProgress: number;
  photoRef?: React.Ref<HTMLDivElement>;
};
export default function AboutCard(props: AboutCardProps): JSX.Element;
```

- [ ] **Step 1: Write the failing tests**

`scroll-stage.test.ts`:

- `range(0.5, 0.4, 0.6) === 0.5`, `range(0.1, 0.4, 0.6) === 0`, `range(0.9, 0.4, 0.6) === 1`
- `ease(0) === 0`, `ease(1) === 1`, `ease(0.5) === 0.5`
- `usePrefersReducedMotion` returns `false` when `window.matchMedia` is undefined, and `true` when it is stubbed to match `(prefers-reduced-motion: reduce)`.

`use-projects.test.tsx` (mock `@/lib/api` the way `work-grid.test.tsx` does, and call `resetProjectsCache()` in `beforeEach`):

- `shares one request and falls back to seed on error`: two components that both call `useProjects()`, `api.projects.list` rejecting. Expect `api.projects.list` to be called once and both to render `seedProjects.length` items.
- `falls back to seed on an empty list`: resolves `[]` → `seedProjects`.

`hanoi-time.test.ts`: `hanoiTime(new Date('2026-12-17T11:30:00Z')) === '18:30'`.

- [ ] **Step 2: Run them to see them fail.** Run `cd client && npx vitest run src/lib/__tests__`. The new tests should FAIL because the modules are missing.

- [ ] **Step 3: Implement the five files**

- `useScrollProgress`: progress = `clamp(-rect.top / (rect.height - innerHeight))`, as in the prototype's `progress()`. Listen to `scroll` (passive) and `resize`, and coalesce into one rAF.
- `useProjects`: a module-level `let pending: Promise<Project[]> | null`.
- `useIntro`: move the effect out of `components/home/intro.tsx` as it is. Do not edit `intro.tsx` yet; Wave 2 deletes it.
- `AboutCard` stub: render a `<div data-about-card>` with the active slide's label and body, and attach `photoRef` to an empty frame. Task 3 replaces the body and keeps the props.

- [ ] **Step 4: Run the tests and typecheck.** Run the same vitest command, then `npm run typecheck`. Expected: PASS.

- [ ] **Step 5: Commit.** Message: `feat(client): scroll-stage, useIntro, useProjects and about-card contract`.

## Wave 1 — parallel (each task owns only its listed files)

### Task 1: intro model drops `heading` and `badge`

**Files:**

- Modify: `client/src/lib/types.ts`, `server/src/types.ts` (`IntroInput` = `{ slides; stats }`)
- Modify: `server/src/validators/intro.validator.ts`, `server/src/repositories/intro.repository.ts` (map only `slides`, `stats`, `updatedAt` on read)
- Modify: `client/src/routes/admin/intro.tsx` (remove the badge and heading fields and state), `client/src/content/default-intro.ts`
- Modify: `client/src/components/home/hero.tsx`, the minimal edit to compile: drop the badge and `h1`, keep the slider
- Tests: `server/src/__tests__/intro.test.ts`, `client/src/routes/admin/__tests__/intro.test.tsx`, `client/src/components/home/__tests__/intro.test.tsx`

**Interfaces:** Produces `IntroInput = { slides: IntroSlide[]; stats: IntroStat[] }`. Consumes nothing new.

- [ ] **Step 1: Update the tests first**
  - Server: the fixtures lose `heading`/`badge`. The "empty heading" 400 case is removed. Add `ignores legacy heading and badge`: PUT with `heading: 'x', badge: 'y'` → 200, and the response body has no `heading` or `badge` key. Add `drops stored legacy fields on read`: write a doc with `heading` straight through the repository's collection, then GET `/api/intro`, and the body has no `heading`.
  - Admin: `queryByLabelText('heading')` and `queryByLabelText('badge')` are null. The update payload equals `{ slides, stats }`.
  - Home intro: drop the h1 and badge assertions. Keep the slide and stats ones.
- [ ] **Step 2: Run them to see them fail.** Run `npm run test:server -- intro` (emulator on :8080 via `npm run dev:emu`) and `cd client && npx vitest run src/routes/admin/__tests__/intro.test.tsx src/components/home/__tests__/intro.test.tsx`.
- [ ] **Step 3: Implement.** The validator returns `{ slides: parseSlides(b.slides), stats: parseStats(b.stats) }`.
- [ ] **Step 4: Run the tests and `npm run typecheck`.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `refactor: drop heading and badge from the intro model`.

### Task 2: greeting stage (`s1`)

**Files:**

- Create: `client/src/components/home/greeting.tsx`, `client/src/components/home/greeting-canvas.ts`
- Test: `client/src/components/home/__tests__/greeting.test.tsx`

**Interfaces:**

- Consumes: `useScrollProgress`, `usePrefersReducedMotion`, `range`, `ease`, `lerp` (Task 0); `useIntro()`; `AboutCard` and `AboutCardProps` (Task 0 stub; Task 3 fills it in).
- Produces: `export default function Greeting(): JSX.Element` and the ids `xin-chao` (the stage section) and `about` (the card wrapper). `greeting-canvas.ts` exports `createGreetingCanvas(canvas: HTMLCanvasElement, opts: { word: string }): { draw(t: number, sp: number): void; resize(): void } | null`, which returns `null` when `getContext('2d')` is null.

Behaviour, with times from the spec §1:

- The section height is `(intro.slides.length * 140 + 480)svh`. That is about 900svh for 3 slides; on touch (`(pointer: coarse)`) use 100 per slide. The sticky frame is `h-[calc(100svh-4rem)]`.
- `sp = range(p, 0, 0.4)` drives greeting → panel → morph. In the morph the panel's rect lerps to `photoRef`'s rect.
- Once the card has arrived (`p ≥ 0.42`), the rest of `p` splits evenly over the slides: `active = floor(...)` and `railProgress` = the fraction inside the stretch. `onSelect(i)` calls `window.scrollTo({ top: <stretch i start>, behavior: 'smooth' })`.
- The stage sets `document.documentElement.dataset.pageTone = 'dark'` while `sp < 0.6`. It deletes it otherwise and on unmount.
- The `h1` is visually hidden (`sr-only`) and reads "xin chào — I'm Hiếu, a Software Engineer". The canvas and panel lines are `aria-hidden`.

- [ ] **Step 1: Write the failing tests** (mock `@/lib/api` with `intro.get` resolving `null`):
  - `has one h1 with the greeting name`: `getByRole('heading', { level: 1, name: /xin chào — I'm Hiếu, a Software Engineer/ })`.
  - `renders the about card`: `findByText(defaultIntro.slides[0].label)`.
  - `reduced motion renders the final state`: stub `matchMedia` to reduce. There is no `canvas` element, the section has no inline `height` style, and the card is visible.
  - `works without canvas support`: jsdom's `getContext` returns null, and rendering does not throw.
  - `greeting clears page tone on unmount`: render, unmount, and `document.documentElement.dataset.pageTone` is `undefined`.
- [ ] **Step 2: Run them to see them fail.** Run `cd client && npx vitest run src/components/home/__tests__/greeting.test.tsx`.
- [ ] **Step 3: Implement.** Port `layout`, `wordMask`, `blueprint` and `drawGreeting` from v13 into `greeting-canvas.ts`. Size the canvas to `devicePixelRatio`. At ≤560px wide, lay out "xin / chào." on two lines.
- [ ] **Step 4: Run the tests and `npm run typecheck`.** Expected: PASS.
- [ ] **Step 5: Browser check.** Mount `<Greeting />` temporarily in `routes/home.tsx` (do not commit that), then follow verify-blog at 1280×800 and 390×844. Check there are no console errors and overflowX is 0, and compare against v13 screenshots at sp ≈ 0, .25, .45, .65, .9.
- [ ] **Step 6: Commit.** Message: `feat(client): greeting stage with panel and morph`.

### Task 3: about card

**Files:**

- Modify: `client/src/components/home/about-card.tsx` (replaces the stub body, keeps `AboutCardProps`)
- Create: `client/src/components/home/stat-count.ts`
- Test: `client/src/components/home/__tests__/about-card.test.tsx`, `client/src/components/home/__tests__/stat-count.test.ts`

**Interfaces:**

- Consumes: `AboutCardProps` (frozen), `IntroInput`.
- Produces:
  - DOM contract for Task 4: the active slide's photo element has `data-carry-source` and `data-carry-src={slide.image}`. Only the active one has it, and only when its image is set.
  - `export function parseStat(v: string): { prefix: string; n: number; decimals: number; suffix: string; year: boolean } | null`
  - `export function formatStat(p: ParsedStat, t: number): string`

Contents, per spec §2:

- A header "■ 02 — about" with an `NN / NN` counter and ← → buttons (`aria-label` "previous slide" / "next slide").
- `role="tablist"` tabs, each numbered, with a sliding pill.
- A rail under the tabs, width `railProgress * 100%`.
- The body: the first sentence is bold; the text blurs and slides by direction when the slide changes.
- Photos that clip-wipe in.
- A mono caption "fig. 0N — {label}", scrambled when it changes.
- The stats row counts up once `revealProgress ≥ 1` (or at once in reduced motion).
- ArrowLeft/ArrowRight on the tablist call `onSelect`.

- [ ] **Step 1: Write the failing tests**
  - `stat-count.test.ts`, `parseStat`:
    - `'~5,000'` → `{ prefix: '~', n: 5000, suffix: '' }`
    - `'2022'` → `year: true`
    - `'24/7'` → `{ prefix: '', n: 24, suffix: '/7' }`
    - `'many'` → `null`

    `formatStat(parseStat('~5,000')!, 1) === '~5,000'`, and `formatStat(parseStat('~5,000')!, 0) === '~0'`.
  - `about-card.test.tsx`:
    - `marks only the active photo as carry source`: with `active: 2`, there is exactly one `[data-carry-source]`, and its `data-carry-src` equals `slides[2].image`.
    - `no carry source when the slide has no image`.
    - `tab click and arrow keys call onSelect`: clicking tab 2 → `onSelect(1)`; ArrowRight on tab 1 → `onSelect(1)`.
    - `counter reads 02 / 03` when `active: 1`.
    - `reduced motion renders the final state`: every stat shows its exact `value` text at `revealProgress: 0`.
- [ ] **Step 2: Run them to see them fail.** Run `cd client && npx vitest run src/components/home/__tests__/about-card.test.tsx src/components/home/__tests__/stat-count.test.ts`.
- [ ] **Step 3: Implement.** Port `setSlide`, `scramble` and `countUp` from v13. For the year, the scramble shows random digits for 450ms and then the value.
- [ ] **Step 4: Run the tests and `npm run typecheck`.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat(client): about card with tabs, wipe photos and count-up stats`.

### Task 4: work reveal (`s2`) and experience

**Files:**

- Create: `client/src/components/home/work-reveal.tsx`, `client/src/content/experience.ts`
- Test: `client/src/components/home/__tests__/work-reveal.test.tsx`

**Interfaces:**

- Consumes: `useScrollProgress`, `usePrefersReducedMotion`, `range` (Task 0); `useProjects()`, `useIntro()`; the `[data-carry-source]` DOM contract (Task 3). It never imports `about-card`.
- Produces: `export default function WorkReveal(): JSX.Element` with section id `work`, and `export function letterImages(carried: string | null, projects: Project[], slides: IntroSlide[]): (string | null)[]`, which returns 4 entries for w, o, r, k. In `experience.ts`: `export type ExperienceRow = { years: string; role: string; org: string; line: string; tags: string[] }` and `export const experience: ExperienceRow[]` with the two rows from spec §3.

- [ ] **Step 1: Write the failing tests** (mock `@/lib/api`; call `resetProjectsCache()`)
  - `letterImages puts the carried photo on o`: with carried `'/projects/aov-post-purchase-upsell.jpg'`, the seed projects and the default slides, expect `['/projects/aov-checkout-upsell.jpg', '/projects/aov-post-purchase-upsell.jpg', '/projects/avada-shop-sim.jpg', '/intro/hanoi-university.jpg']`.
  - `letterImages never repeats and pads with null`: with no projects and no slide images, the result is `[null, null, null, null]` when carried is null.
  - `renders letters without a carry source`: no `[data-carry-source]` in the document, and the heading `work.` (`getByRole('heading', { level: 2, name: 'work.' })`) renders without throwing.
  - `lists experience rows`: `getByText('Avada Group · AOV.ai')` and `getByText('HANU')`.
  - `reduced motion renders the final state`: a static heading, the rows visible, and no inline `height` on the section.
- [ ] **Step 2: Run them to see them fail.** Run `cd client && npx vitest run src/components/home/__tests__/work-reveal.test.tsx`.
- [ ] **Step 3: Implement.** Section height is 300svh. Timings come from spec §3: the carry overlay arcs from the source rect to the word box; the outside dissolves over 0–.06; the letters wipe bottom-up over .07–.21; the word shrinks top-left over .30–.52; the experience rises from .46. Port `cover()` for object-fit on the letter canvases.
- [ ] **Step 4: Run the tests and `npm run typecheck`.** Expected: PASS.
- [ ] **Step 5: Browser check.** Mount `<Greeting /><WorkReveal />` temporarily and check that the carry lands on the "o" at 1280 and 390, with no overflow.
- [ ] **Step 6: Commit.** Message: `feat(client): work reveal with letter images and experience`.

### Task 5: work grid headings

**Files:**

- Modify: `client/src/components/home/work-grid.tsx`, `client/src/components/home/__tests__/work-grid.test.tsx`

**Interfaces:** Consumes `useProjects()` and `resetProjectsCache()`. The component's export is unchanged.

- [ ] **Step 1: Update the test.** Regions are named `highlight projects` and `personal projects`. Each group shows its description, using the exact copy from spec §4. Call `resetProjectsCache()` in `beforeEach`.
- [ ] **Step 2: Run it to see it fail.** Run `cd client && npx vitest run src/components/home/__tests__/work-grid.test.tsx`.
- [ ] **Step 3: Implement.** `GROUPS` gains `lede`. The heading row is `flex justify-between items-end`, with the lede `max-w-[420px] text-right`; at `max-[560px]` it stacks and aligns left. Replace the local fetch with `useProjects()`. The cards are unchanged.
- [ ] **Step 4: Run the tests and `npm run typecheck`.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat(client): highlight/personal project headings with ledes`.

### Task 6: stack card

**Files:**

- Modify: `client/src/components/home/tools-card.tsx`
- Create: `client/src/content/stack.ts`
- Test: `client/src/components/home/__tests__/tools-card.test.tsx`

**Interfaces:**

- Consumes: `useProjects()`.
- Produces: `export const stack: { area: string; tools: string[] }[]` with the five rows from spec §5, verbatim. Also `export function toolCounts(projects: Project[]): Map<string, number>`, keyed by lower-case tag.

- [ ] **Step 1: Write the failing tests**
  - `counts tools from project tags case-insensitively`: tags `['react', 'React', 'Koa']` across two projects give `react` → 2 and `koa` → 1.
  - `renders every area and chip, with counts only where used`: the `backend` row is present, the `Koa` chip shows its count, and `Node.js` shows no count.
- [ ] **Step 2: Run it to see it fail.** Run `cd client && npx vitest run src/components/home/__tests__/tools-card.test.tsx`.
- [ ] **Step 3: Implement.** One card with a row per area: a mono area label, then chips. Match v13's `#stack-rows` styling.
- [ ] **Step 4: Run the tests and `npm run typecheck`.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat(client): stack card counted from project tags`.

### Task 7: contact CTA

**Files:**

- Modify: `client/src/components/home/contact-cta.tsx`
- Test: `client/src/components/home/__tests__/contact-cta.test.tsx`

**Interfaces:** Consumes `CONTACT_EMAIL` and `socials` from `content/socials.tsx`, and `hanoiTime` from `@/lib/hanoi-time` (Task 0). Produces nothing shared.

- [ ] **Step 1: Write the failing tests**
  - `links the email`: a link with `href` `mailto:${CONTACT_EMAIL}`.
  - `lists every social`: one link per `socials` entry, named by its `label`.
  - `links the contact form`: `getByRole('link', { name: /open the contact form/ })` with `href` `/contact`. Render inside `MemoryRouter`.
  - `shows the Hà Nội time`: with `vi.setSystemTime(new Date('2026-12-17T11:30:00Z'))`, the text `18:30` is present.
- [ ] **Step 2: Run them to see them fail.** Run `cd client && npx vitest run src/components/home/__tests__/contact-cta.test.tsx`.
- [ ] **Step 3: Implement.** The layout and night-tone colours come from v13's `#contact`. The time refreshes every 30s.
- [ ] **Step 4: Run the tests and `npm run typecheck`.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat(client): contact chapter with mail, socials and local time`.

### Task 8: footer

**Files:**

- Modify: `client/src/components/layout/footer.tsx`
- Test: `client/src/components/layout/__tests__/footer.test.tsx`

**Interfaces:** Consumes `socials`, `CONTACT_EMAIL`, `useLocation`, and `hanoiTime` (Task 0). Produces nothing shared.

- [ ] **Step 1: Write the failing tests** (render inside `MemoryRouter`)
  - `shows on-this-page only on home`: at `/`, `getByRole('navigation', { name: 'on this page' })` has links to `#xin-chao`, `#about`, `#work`, `#chapter-stack` and `#chapter-contact`. At `/blogs`, `queryByRole('navigation', { name: 'on this page' })` is null.
  - `projects is not a link yet`: `getByText('projects')` has no ancestor `a`, and the text "soon" is present.
  - `pages link home, blog and contact`: the hrefs `/`, `/blogs` and `/contact`.
- [ ] **Step 2: Run them to see them fail.** Run `cd client && npx vitest run src/components/layout/__tests__/footer.test.tsx`.
- [ ] **Step 3: Implement.** Use four columns, two under 860px with the brand full width. Below them, the giant "hieu.dev" wordmark with a blue middle dot. The bottom bar reads "© 2026 Nguyễn Trọng Hiếu · made with care" and "vol. 01 · Hà Nội HH:MM". The footer's background is night (`#172554`), with full-bleed `mx-auto max-w-7xl px-8` inner content.
- [ ] **Step 4: Run the tests and `npm run typecheck`.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat(client): detailed site footer`.

### Task 9: chapters numbering and home full-bleed layout

**Files:**

- Modify: `client/src/components/home/chapters.tsx`, `client/src/components/layout/route-area.tsx`
- Tests: `client/src/components/home/__tests__/chapters.test.tsx`, `client/src/components/layout/__tests__/route-area.test.tsx`

**Interfaces:** Produces `Chapter.number?: string`. `Chapters` wraps itself in `mx-auto max-w-7xl px-8`. `Chapters` writes and clears `data-page-tone` only while one of its chapters is intersecting; before any is active, it leaves the attribute alone.

- [ ] **Step 1: Write the failing tests**
  - `marks home full-bleed`: `/` → `dataset.layout === 'full'`, and `/blogs` → undefined. The admin cases stay.
  - `uses the chapter number in the label`: a chapter with `number: '04'`, label `stack` and a title renders the text `04 / stack`.
  - `does not touch page tone before a chapter is active`: set `dataset.pageTone = 'dark'`, render `Chapters` with an IntersectionObserver stub that never fires, and the value is still `'dark'`.
- [ ] **Step 2: Run them to see them fail.** Run `cd client && npx vitest run src/components/home/__tests__/chapters.test.tsx src/components/layout/__tests__/route-area.test.tsx`.
- [ ] **Step 3: Implement.** Change `active` to `string | undefined`, starting `undefined`. The tone effect returns early while it is undefined. The side index shows `c.number ?? String(i + 1).padStart(2, '0')`.
- [ ] **Step 4: Run the tests and `npm run typecheck`.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat(client): numbered chapters and full-bleed home`.

## Wave 2 — integration (one worker, after every Wave 1 task merges)

### Task 10: compose home, delete the old hero, verify, document

**Files:**

- Modify: `client/src/routes/home.tsx`
- Delete: `client/src/components/home/{hero,intro-slides,stats,intro}.tsx` and `__tests__/intro.test.tsx`, after grep shows no importers. Move any assertion still worth keeping into `greeting.test.tsx`.
- Modify: `CHANGELOG.md`, `ARCHITECTURE.md`, `CONCEPTS.md` (the intro model without heading or badge; the home stages)
- Test: `client/src/routes/__tests__/home.test.tsx`

**Interfaces:** Consumes every Wave 1 export. `home.tsx` renders `<Greeting /><WorkReveal /><Chapters chapters={CHAPTERS} />`, where `CHAPTERS` is:

- `{ id: 'chapter-work', label: 'work', tone: 'paper', content: <WorkGrid /> }`
- `{ id: 'chapter-stack', label: 'stack', number: '04', title: 'stack', lede: <stack lede>, tone: 'sky', content: <ToolsCard /> }`
- `{ id: 'chapter-contact', label: 'contact', number: '05', title: 'say hello', lede: <contact lede>, tone: 'night', content: <ContactCTA /> }`

- [ ] **Step 1: Write the failing test.** `home renders the sequence in order`: inside `MemoryRouter` with `api` mocked, the ids `xin-chao`, `about`, `work`, `chapter-work`, `chapter-stack` and `chapter-contact` appear in document order, with exactly one `h1`.
- [ ] **Step 2: Run it to see it fail, then compose `home.tsx` and delete the dead files.**
- [ ] **Step 3: Run the full checks.** Run `cd client && npx vitest run`, `npm run typecheck`, and `npm run test:server` (emulator up). Expected: all green.
- [ ] **Step 4: Run the browser check (verify-blog).** On the emulator stack, at 1280×800 and 390×844, take screenshots of:
  - the greeting
  - the panel
  - the morph landing
  - each slide
  - "work." with letters
  - experience
  - the project list
  - stack
  - contact
  - the footer

  Each one needs zero console errors and overflowX 0. Then repeat once with reduced motion emulated, and check that `/blogs` keeps its container and has a light nav.
- [ ] **Step 5: Update the docs.** Update the CHANGELOG entry and the ARCHITECTURE/CONCEPTS lines, then run `npx markdownlint-cli2 "**/*.md"`.
- [ ] **Step 6: Commit.** Message: `feat(client): v13 home sequence`.
