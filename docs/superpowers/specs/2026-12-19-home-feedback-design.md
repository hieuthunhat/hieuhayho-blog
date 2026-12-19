# Home feedback round: boot language, about copy, notebook journey, footer

Date: 2026-12-19. Source: the owner's feedback document (14 numbered items, item 7 absent, plus a closing note on how sections connect), brainstormed with the owner in the visual companion (mockups `journey-v2.html`, `footer-v3.html` under `.superpowers/brainstorm/`).

## Intent

The home page reads as disconnected blocks, and several details feel unfinished (boot accepts clicks too early, about copy too thin, tab switching laggy, section titles weak, footer plain). The owner wants the page to read as one journey that starts on a blank sheet and ends on a lavish, classic-European page, in their own style. The chosen theme is a Leonardo da Vinci–style notebook: original procedural drawings (gears, a domed tempietto) at Vitruvian-Man level of detail, never copies of Leonardo's works.

Success: a visitor scrolling from the greeting to the footer sees the drawing build up section by section and ends on a complete notebook page that carries the owner's contact info; every numbered item below is visibly addressed; nothing that works today breaks.

## Goals, non-goals, anti-goals

Goals: the 13 items in the review matrix, the journey, and an updated `.impeccable.md`.

Non-goals: full-site translation (the Vie/Eng choice changes only the greeting word; all site copy stays English, decided by the owner 2026-12-19); new API fields; admin changes beyond what the about copy needs; a real portrait photo (the owner sends it later).

Anti-goals: copying real Leonardo artworks or scans; decorative text that competes with real info; a footer that only works on desktop; breaking the boot sound, the scroll-driven greeting, the work reveal, or reduced-motion fallbacks.

## Review matrix

| # | Feedback | Assessment | Reason | Action |
|---|---|---|---|---|
| 1 | Clicks before the boot bar reaches 100% must not start the sound | Sound | Today `press` sets `pressed` at any time, so a mid-fill click plays the sound early and skips the prompt | Keep & do |
| 2 | After 100%, show two options on the bar: Vie / Eng | Needs refinement | Two buttons replace "press any key"; choosing one is the user gesture that unlocks audio. Keyboard needs a path too | Refine & do: buttons + `V`/`E` keys + arrow/Enter focus; nothing before 100% |
| 3 | A "Hello" version of the "xin chào" word | Sound | Eng draws `hello`, Vie draws `xin chào`; the rest of the site stays English | Keep & do |
| 4 | Portrait frame on the blue "I'm Hiếu / a Software Engineer" panel, photo later | Sound | Free space top-right of the panel; needs a placeholder until the photo exists | Keep & do: rounded frame with placeholder, one constant to set the photo |
| 5 | About-me body too short | Sound | Prod `/api/intro` returns "Intro not set", so `default-intro.ts` is live | Keep & do, using only facts already on the site |
| 6 | Clicking a tab is slow; scroll and click should feel the same | Sound | `select()` smooth-scrolls through a 140svh stretch per slide, then the card plays a 720ms transition | Refine & do: instant jump, shorter stretch, faster transition |
| 8 | Study and hobby copy rambles: rewrite as tight bullet points | Sound | Body renderer has no list support | Keep & do: `- ` lines render as a list |
| 9 | HANU row in experience differs from the study slide | Sound | Different sentences for the same facts | Keep & do: same wording in both |
| 10 | Section titles ("highlight projects", …) must stand out: bigger, uppercase, an effect | Conflicts with `.impeccable.md` (sentence case, no uppercase) | Owner's explicit request overrides; update the design rules | Refine & do: uppercase serif display titles, ink-reveal + sanguine underline; same treatment on chapter titles for consistency |
| 11 | More space between highlight and personal projects | Sound | `mb-6` between groups | Keep & do |
| 12 | Stack chips link to each technology's site | Sound | Concepts without one home (RAG, agent orchestration) need a canonical explainer link | Keep & do |
| 13 | Replace "say hello" with "Stay Connected" cycling through languages like the iPhone hello screen | Sound | Script font covers Latin scripts only | Refine & do: Latin-script languages only; static under reduced motion |
| 14 | Footer: creative, classic-European | Sound | Owner picked option A: a complete notebook page gathering the journey's drawings | Keep & do |
| — | Sections should read as a journey, blank page → most lavish at the end | Sound, large | Conflicts with the blueprint direction and with the dark "night" contact tone | Refine & do: notebook journey; contact moves from night blue to deep parchment |

## Approaches considered (journey + footer)

1. **Procedural SVG drawn in the browser (chosen).** Port the mockup engine (seeded RNG, short left-handed hatching, gears, tempietto, sanguine wash, mirror text) to a TS module that builds each section's drawing into an SVG once on mount; CSS draws it in when the section enters view. Exactly what the owner approved, resolution-independent, every stroke can animate. Cost: SVG with filters is heavier to paint; mitigated by drawing once, `aria-hidden`, hiding section art on small screens.
2. **Pre-rendered images (PNG/WebP per section).** Cheapest at runtime, but cannot draw in stroke by stroke, blurs on large screens, and every tweak needs a re-render pipeline.
3. **Canvas renderer like the greeting.** Fits the existing canvas pattern, but redraw-on-resize, no CSS draw-in, and the footer's links would still need an HTML layer.

## Design

### Boot (items 1–3), `greeting.tsx`, `lib/boot-sound.ts`

- The press listener ignores every pointer/key event until the bar has reached 100% (`waiting` true). Before that nothing plays and nothing is remembered.
- At 100% the "press any key / tap to start" line becomes two buttons under the bar: `Vie` and `Eng`, mono, styled like the bar (blue glow on hover/focus). `V`/`E` keys pick directly; `←`/`→` move focus between them, `Enter`/`Space` picks. Other keys and clicks elsewhere do nothing.
- Picking plays the boot sound (the click/keydown is the gesture), stores the choice in `bootSession.lang`, and the canvas draws `xin chào` (Vie) or `hello` (Eng). The `sr-only` h1 uses the chosen word.
- Scrolling past the boot before choosing still skips it, with `xin chào` as before.
- The greeting canvas word is a constructor option today; it is created once the choice is known (or with the default when skipped). Its accent effect looks for `à` and must no-op for `hello`.

### Portrait frame (item 4), greeting overlay

- Inside the blue panel overlay, top-right: a 4:5 frame, width `clamp(120px, 20vw, 340px)`, `right: 7vw`, `top: 12%`, so it clears the two text lines. It enters with the first text line's slide-in and leaves with the overlay.
- Look: rounded 18px photo well inside a 1px white/45 hairline frame with an 8px passe-partout gap, four small corner ticks (blueprint registration marks), mono caption `fig. 00 — portrait` beneath. Palette stays the panel's blue/white.
- Content: `GREETING_PORTRAIT` constant in `content/default-intro.ts` (`null` now). When `null`, the well shows a subtle diagonal hatch and the caption; when set, an `<img>` with `object-cover` fills the rounded well.

### About copy (items 5, 8, 9), `content/default-intro.ts`, `about-card.tsx`, `content/experience.ts`

- About me (facts already on the site only):
  > I’m Nguyễn Trọng Hiếu, a software engineer in Hà Nội. I started writing code at 17 and have kept at it ever since.
  >
  > Since 2025 I’ve built AOV.ai at Avada Group — Shopify apps that ~5,500 stores run on, rated 4.9★. I take features end to end: flows and schema first, then Koa and React, then the support tickets after launch.
- Study: lead `Software Engineering at Hanoi University (HANU), since 2022.` then bullets: `Began just as AI reached everyday tools — and kept building anyway.` / `Data structures and algorithms, and database design.` / `Building apps end to end, plus the foundations of AI.`
- Hobby: lead `Off the clock: reading, side projects and history.` then bullets: `Psychology books — why people think and act the way they do.` / `Code for fun — small things nobody asked for, just to see if they work.` / `History — the past explains a lot of the present.`
- `Body` renders a paragraph whose lines all start with `- ` as a `<ul>` (disc, primary markers); the lead sentence of the first paragraph stays bold. Admin-saved intros use the same syntax.
- HANU experience row: `line` = the first study bullet, `points` = the other two, same wording.

### Tab speed (item 6)

- `select()` jumps (`behavior: 'instant'`) instead of smooth-scrolling, so the active slide changes on the next frame.
- Slide stretch per slide: 140svh → 90svh (fine pointer), 100svh → 70svh (coarse).
- About-card slide transition 720ms → 420ms total (text out 110ms, in 220ms, image wipe 420ms, caption scramble 260ms).

### Section titles (items 10, 11)

- A shared `SectionTitle` (number + title + optional lede): Cormorant Garamond 700, uppercase, `letter-spacing: .14em`, `clamp(2.25rem, 5vw, 3.5rem)` for project groups; chapter titles use the same face at `clamp(3rem, 8vw, 6rem)`. On first view the letters reveal left→right (clip-path, 1.2s) and a hand-drawn sanguine underline draws in after. Reduced motion: shown at rest.
- Applies to: highlight projects, personal projects, stack. The contact chapter uses a small uppercase label plus the cycling title (item 13). The experience heading stays the work-reveal canvas word.
- Groups get `mt-24` between them plus a thin rule with a centred dot, so the two groups read as separate.

### Stack links (item 12), `content/stack.ts`, `tools-card.tsx`

- `tools` become `{ name, href }`. Chips render as external links (`target=_blank`, `rel=noreferrer`) with `↗`, hover to sanguine. URLs: Koa `https://koajs.com`, GraphQL `https://graphql.org`, Spring Boot `https://spring.io/projects/spring-boot`, Firebase `https://firebase.google.com`, PostgreSQL `https://www.postgresql.org`, React `https://react.dev`, Claude `https://www.anthropic.com/claude`, Agent orchestration `https://www.anthropic.com/engineering/building-effective-agents`, MCP `https://modelcontextprotocol.io`, RAG `https://en.wikipedia.org/wiki/Retrieval-augmented_generation`. Each URL checked to resolve before shipping.

### Stay Connected (item 13)

- Contact chapter: `<h2>` reads "Stay Connected" for assistive tech; visually a Dancing Script line that writes in (clip reveal, 1.3s) and cycles every 2.6s: Stay Connected (English) → Restiamo in contatto (Italiano) → Giữ liên lạc nhé (Tiếng Việt) → Restons en contact (Français) → Sigamos en contacto (Español) → Bleiben wir in Kontakt (Deutsch). A small italic language label under it. Cycling pauses when off-screen or the tab is hidden; reduced motion shows "Stay Connected" only.

### Notebook journey

- Rule for text: the owner's real information stays English; decorative background text (mirror-written blocks, technical notes around drawings, folio numbers) is real Italian written for this site, lighter and thinner than the info.
- Page tones per stage (chapters background, replacing the blue tones for these chapters):

  | Stage | Paper | Dot grid | Ink | Drawing |
  |---|---|---|---|---|
  | 02 about (greeting) | white | blue, as today | blue | none (blank sheet) |
  | 03 experience | white | blue, as today | blue graphite | construction lines of gear a (circles, square, axes), right side of the stage, low opacity |
  | 04 work | `#f8f1e1` vellum | faint | blue-brown `#2f2a40` | gear a outlined, no shading; first mirror-text block |
  | 05 stack | `#f1e3c2` ivory | none | brown `#4a2c14` | gears a, b, c meshing, hatched, sanguine wash, Italian notes |
  | 06 contact | `#e8d4a8` parchment + vignette | none | sepia `#3f220c` | tempietto dome hatched, dense mirror text, gears at the corner |
  | footer | full sheet | none | sepia | everything, complete |

- The "night" contact tone is dropped; contact text colours switch to ink on parchment and `pageTone` no longer goes dark there.
- `lib/notebook/` holds the engine (seeded RNG, hatch, gear, tempietto, construction, mirror block, Italian strings) and one composer per stage. `NotebookArt` renders a decorative `<svg aria-hidden>` absolutely behind a section's content, builds it once on mount, and adds the "drawn" state on first view; draw order: construction → outlines → hatching → sanguine → notes. Reduced motion: drawn state immediately. Below 768px the section art is hidden (content is full width there); the footer sheet always shows.
- Fonts (self-hosted via `@fontsource`): Cormorant Garamond (titles), Dancing Script (handwritten info, Stay Connected), Italianno (the name), IM Fell English (decorative Italian; Latin only, never used for Vietnamese).

### Footer (item 14), `components/layout/footer.tsx`

- A full notebook page (parchment, foxing, vignette) with the approved drawing: three gears annotated with the stack, crank and weight, the tempietto, construction geometry, sanguine wash, mirror text, Italian notes, folio `f. 7 r.`.
- Info is real HTML laid over the sheet in handwriting: the name in Italianno top-right with a sanguine underline, `software engineer in Hà Nội — building web products end to end.`, `hieu.dev`; `pages` (home, blog, contact, projects — soon) and `elsewhere` (socials ↗, Email ↗) as numbered margin notes; a timeline scale `2022 HANU · 2025 Avada · 2026 now`; colophon `© 2026 Nguyễn Trọng Hiếu · made with care · Hà Nội {live time}`; `↑ back to top`. All links keep today's targets.
- ≥ 860px: the sheet keeps a 3:2 page with the info positioned as in the mockup. Below: the drawing shows full width at 3:2, and the info flows below it on the same parchment in one column.
- Still hidden on `/admin`.

### Design rules, `.impeccable.md`

Update: the aesthetic becomes "blueprint that turns into a Leonardo-style notebook as you scroll"; sentence case stays for UI copy, but section display titles are uppercase serif (owner request 2026-12-19); decorative Italian text rule; the font list above.

## Constraints

- Keep reduced-motion and no-canvas fallbacks working for every changed piece.
- Client-only change; no API or type changes (`IntroInput` bodies stay strings).
- Update `CHANGELOG.md`; focused vitest for every touched component, `npm run typecheck`, `npm run build:client`, browser check of home + one other page with the new footer.
- Delivery: a preview first (push the branch, Vercel builds a preview URL); production (`master`) only after the owner approves the preview.

## Left to the builder

Exact pixel positions of the footer overlay at each breakpoint; how the section art sits relative to each chapter's content box; test shapes; splitting the engine into files.

Calls I made without asking (owner can overrule): chapter titles get the same uppercase treatment as the project groups; contact drops the night tone; section art hidden below 768px; HANU row wording follows the study bullets; the Italian strings; the about-me wording.
