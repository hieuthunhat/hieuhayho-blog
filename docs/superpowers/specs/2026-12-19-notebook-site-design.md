# Notebook site: candle intro, handwriting, one contact sheet

Date: 2026-12-19. Owner approved each part in conversation; mockups in `.superpowers/brainstorm/94539-1797635492/content/` (`fonts.html`, `contact-footer.html`, `blog.html`). Builds on `2026-12-19-home-feedback-design.md` (branch `master-2`, preview approved as the base).

## Intent

The owner liked the Leonardo-notebook journey on the home page and wants the **whole site** in that vibe, not a blueprint that turns into a notebook. The site should feel like opening an old notebook on a Renaissance desk by candlelight: the visitor lights a candle, the scroll unrolls, a quill writes "Hello", and every page after that is ink on paper in a handwriting font.

Success: a visitor's first ten seconds are the candle scene, and nothing on any public page looks like the old blue blueprint.

## Goals

1. Replace the boot screen (bar, Vie/Eng, boot sound) with the candle → scroll → quill "Hello" intro, with fire, paper and pen sounds.
2. Every page in the notebook look: parchment paper, sepia ink, sanguine accent; no blue dot grid, blue panel or white cards on public pages.
3. 100% handwriting type: **Tangerine** for display (name, titles, headings), **Kalam** for everything read (nav, buttons, labels, body, blog posts, forms). Code stays monospace.
4. The home contact chapter and the footer become **one sheet**, which is the footer of every public page.
5. A paper-shift sound when the visitor moves to another home chapter, and a mute toggle.

## Non-goals

- Vietnamese text. All visible copy is English; Vietnamese words are written without diacritics (`Nguyen Trong Hieu`, `Ha Noi`, `Hieu`). All blog posts are English (owner, 2026-12-19). "xin chào" and the Vie/Eng choice are gone.
- New API fields or admin features. Admin gets the paper colours and fonts only; its layout and editor stay.
- Photo-realistic or 3D scenes (owner picked the illustrated option A).

## Anti-goals

- **A drawing on top of text, anywhere.** Drawings get their own column or empty space; on narrow screens they move below the text or hide. Never under or over words, links or form fields.
- Copying real Leonardo pages or scans; recreating any existing game or brand look.
- Sound before the visitor's first click or key (browsers block it, and it would be rude).
- Handwritten code blocks (unreadable, and copying breaks).
- Breaking reduced-motion, keyboard access, existing link targets, or the scroll-driven panel → about card hand-off.

## Approaches

**Intro scene** (owner chose A):
- **A. Illustrated ink drawing, drawn by code (chosen).** Desk, candle, rolled scroll and quill in the same pen-and-hatch language as `lib/notebook/`; candlelight as a flickering warm radial light over a dark scene. Light, sharp at any size, matches the rest of the site; not "realistic".
- B. Oil-painting / photographic stills or video: realistic, but several MB, clashes with the ink drawings, and needs art the builder cannot make.
- C. Real 3D (three.js): most realistic light and zoom, but heaviest, most work, and janky on phones.

**Sound start** (owner chose B): two clicks. Browsers allow audio only after a gesture, so the first click lights the candle *with* its sound; the second opens the scroll. (A, one click with a silent self-lighting candle, was rejected: the fire sound would miss the lighting.)

**Fonts** (owner chose set A of four): Tangerine + Kalam. Rejected: Homemade Apple + Caveat, Cedarville Cursive + Architects Daughter, Pinyon Script + Patrick Hand. Vietnamese-capable fonts were dropped at the owner's request.

**Contact + footer** (owner chose A of two): contact is the body of the sheet with the drawing in its own right column; the identity strip (name, pages, timeline, colophon) runs along the bottom. Rejected: B, a centred letter with the drawing as a faint watermark (drawing loses its role).

**Site restyle:** one theme change (tokens and fonts in `client/src/globals.css`) plus a pass over each public component. The only sensible way: the site already themes through CSS variables and Tailwind tokens; per-page overrides would drift.

## Design

### 1. Intro (replaces the boot in `components/home/greeting.tsx`, `greeting-canvas.ts`, `lib/boot-sound.ts`)

Sequence, once per page load:

1. **Dark desk.** The screen is near-black warm brown; the desk and objects are barely visible. Centre, small Kalam text fades in: `light the candle` (with `click or press Enter` smaller beneath). Owner may change the wording.
2. **Light** (first click, or Enter/Space; focus on a real button, as today's Vie button): the candle on the **right** of the desk flares, then settles into a flickering flame. The light spreads from the flame across a Renaissance wooden desk (grain, edge, perhaps a candleholder). On the desk, already there: a **rolled-up old paper scroll** in the middle and a **quill** on the **left**. Light falls off with distance from the flame and flickers with it (intensity and slight position jitter; shadows of the scroll and quill lean away from the flame). Fire sound starts (loop). Then centre text: `unroll the scroll`.
3. **Zoom and unroll** (second click / Enter / Space): the view zooms in to the scroll while it unrolls **top to bottom**; paper rustle sound.
4. **Hello**: the quill writes `Hello` on the opened paper, stroke by stroke, with a pen-scratch sound while it writes.
5. **Release**: scrolling is locked from step 1 until `Hello` is finished; then the page scrolls and the existing flow continues (the `I'm Hieu / a Software Engineer` panel, then the about card). Fire sound fades to a low ambience and keeps burning quietly on the home page.

Rules:
- Scrolling (wheel, touch, keys) before the first click skips the intro: no sound, the end state (open scroll with `Hello`) is shown, the flow continues. After the first click, scrolling stays locked until `Hello` is written (a few seconds); this is the owner's "only after Hello may the visitor scroll".
- Keys: Enter/Space act on the focused prompt button; nothing before the scene has finished fading in counts.
- Reduced motion: no flicker, zoom or writing; the lit desk with the open scroll and `Hello` shows at once, no sound until the visitor enables it via the mute toggle.
- No canvas: same static end state as reduced motion.
- `h1` (sr-only) reads `Hello — I'm Hieu, a Software Engineer`.
- The drawing is original, procedural, in the notebook engine's language (seeded hatch, ink lines), extended with the candle light. Light may be canvas 2D or SVG with filters; the builder picks for performance (the scene animates for seconds, so it must hold 60 fps on a mid-range phone).

### 2. Sound (`lib/boot-sound.ts` → a small sound module)

- Sounds: **fire** (loop), **paper unroll/rustle**, **pen scratch** (during the writing), **page shift** (short paper slide). The old boot sound and `client/public/sounds/boot.m4a` are removed.
- Source: an audio file in `client/public/sounds/` when present, else a Web Audio synthesis (as the boot sound does today). The builder looks for CC0 recordings (e.g. freesound.org CC0) and records the source and licence of each file in `CHANGELOG.md`; synthesis fills any gap.
- **Page shift**: on the home page, each time the current chapter changes (about → experience → work → stack → contact sheet), play it once, quietly, debounced so fast scrolling plays at most one per ~600 ms. Only after the first-click gesture.
- **Mute toggle** in the nav (all pages): a small quill/candle icon button with an accessible name ("sound on"/"sound off"); state saved in `localStorage` and respected on the next visit (muted visitors still see the intro, silently).
- Fire ambience: after `Hello`, low volume; stops when leaving the home page or when muted.
- The nav is hidden during the intro, so the intro scene has its own small sound toggle in a corner (same state as the nav toggle). Builder's call, made in the builder check.
- Visitors who skip the intro by scrolling: the first click or key press anywhere unlocks sound; page-shift plays from then on; the fire ambience starts only from the candle click (they never get it). Builder's call.

### 3. Visual system (`client/src/globals.css`, `.impeccable.md`)

- Paper `#f4ead2` (pages) with a subtle vignette/fibre texture; deeper parchment `#e8d4a8` for the contact sheet; ink `#3a2410` / sepia `#3f220c`; sanguine `#a8462a` accent (underlines, active nav, hover, wax seals). Existing per-chapter tones may stay as small variations of paper (vellum/ivory/parchment) — no blue, no dark tone except the intro.
- Fonts self-hosted via `@fontsource`: `tangerine` (700, 400) and `kalam` (300, 400, 700). Tokens: `--font-display: 'Tangerine'`, `--font-sans`/body: `'Kalam'`. Geist, Cormorant Garamond, Dancing Script and Italianno are removed from public pages. IM Fell English stays **only** for the decorative Italian notes. Code (`pre`, `code`, editor code) keeps a monospace font on a dark ink background.
- Sizing: Tangerine runs small for its em size; display sizes need ~1.4× today's values (mockup: 46–64px titles at desktop). Kalam body ~17–19px, line-height ~1.5.
- Uppercase display titles (from the last round) end: Tangerine is a script; titles are sentence case, script, with the sanguine underline.
- Copy without diacritics everywhere it is visible: `content/default-intro.ts`, `content/socials.tsx`, `contact-cta.tsx`, `footer.tsx`, `stay-connected.tsx` (drop the "Giữ liên lạc nhé" entry; the remaining languages are Latin-1 and render in Tangerine), greeting text. Italian notes keep their accents (Tangerine/IM Fell cover Latin-1).
- `.impeccable.md`: rewrite the aesthetic direction to "a Renaissance notebook by candlelight", the type rules above, the drawing-never-on-text rule.

### 4. Home page (`routes/home.tsx`)

Order: intro → `I'm Hieu / a Software Engineer` panel → about card → experience → work → stack → contact sheet (= footer).

- **Panel**: ink on paper instead of the blue panel (two lines in Tangerine/Kalam weight contrast; portrait frame stays, restyled as an ink-ruled frame). It still morphs into the about card's photo frame as today.
- **About card**: a sheet of paper clipped to the page (no white card, no hairline blue border); tabs and slide body in Kalam; stats in Tangerine numerals.
- **Experience** ("work." canvas word in Tangerine), **work** (project cards become paper notes; images framed in ink), **stack** (chips become ink-bordered labels, sanguine on hover): keep the notebook art per chapter, growing denser down the page, in its own space (right column / empty areas), never under text.
- Chapter 06 is removed from `CHAPTERS`; the section index's last item `06 — contact` points to the footer sheet.
- Below 768px: chapter art hidden (as today).

### 5. Contact sheet = site footer (`components/layout/footer.tsx`, `components/home/contact-cta.tsx`, `stay-connected.tsx`)

Approved layout A (mockup `contact-footer.html`), on every public page, hidden on `/admin`:

- Left (body): small label `contact`; `Stay Connected` cycling title (Tangerine; English, Italiano, Français, Español, Deutsch); the lede "Questions, ideas, or just want to talk shop — I read every message."; the email as the main link; rows Phone / GitHub / LinkedIn / X; a `write a letter →` button to `/contact`.
- Right column: the drawing (tempietto, gears, construction lines, mirror text), sized to its column. It never extends under the left body or the bottom strip.
- Bottom strip: `Nguyen Trong Hieu` (Tangerine) and the tagline; pages `i. home ii. blog iii. contact` (and `projects — soon` if kept); timeline `2022 HANU · 2025 Avada · 2026 now`; colophon `© 2026 Nguyen Trong Hieu · made with care · Ha Noi {live time} · ↑ back to top`.
- The old footer's separate "elsewhere" list is gone (the social rows replace it).
- < 860px: one column — body, then the strip; the drawing goes below the strip at full width (or hides below 480px), never overlapping.

### 6. Other pages

- **`/blogs`** (mockup `blog.html`, left): title `The Notebook`, entries as notebook items: date column, Tangerine title, one-line summary, tags, cover image as a pinned picture — a **red wax seal** (sanguine disc with an `H`) at its top corner instead of tape, deckle-edged (rough) paper border.
- **`/blogs/:slug`**: meta line, Tangerine title with sanguine underline, Kalam body, Tangerine `h2`/`h3`; optional faint Italian margin notes in empty margins only; code blocks monospace on dark ink; images framed like the list's pictures.
- **`/contact`**: the form as a letter on paper (fields as ruled lines, Kalam), same targets and behaviour as today.
- **404**: a blank notebook page with one handwritten line and a link home.
- **Nav**: paper background, Kalam links, sanguine underline for the active one, the mute toggle; logo stays.
- **Admin**: paper colours and Kalam/Tangerine via the shared tokens; layout, editor and tables unchanged; code in the editor stays monospace.

## Content from the database

The live intro (`site/intro`), projects (`/api/projects`) and posts come from Firestore and may contain Vietnamese diacritics, which Tangerine/Kalam cannot draw. Decided by the owner (2026-12-19): the owner rewrites that stored text in `/admin` as English without diacritics. No code-side stripping and no Vietnamese fallback font. The plan ends with a checklist of every stored field to rewrite (intro, each project, each post title/summary/body) so the owner can do it before production.

## Constraints

- Client-only; no API or type changes.
- Keep: reduced-motion and no-canvas fallbacks for every animated piece; keyboard path through the intro; all current link targets; `/admin` without the footer sheet.
- Performance: the intro must not block first paint; drawings built once; heavy hatch kept within the budgets set in the last round (`lib/__tests__/notebook.test.ts`).
- Tests: focused vitest for each changed component (intro state machine, scroll lock, skip-by-scroll, mute persistence, page-shift debounce, footer layout links), `npm run typecheck`, `npm run test:client`, `npm run build:client`, browser check at 1440 and 390 (intro both clicks, skip, reduced motion, blog list/detail, contact sheet on home and on a blog page).
- `CHANGELOG.md` updated, including each sound file's source and licence.
- Delivery: push `master-2` for a Vercel preview; production only after the owner approves.

## Status

Approved by the owner on 2026-12-19.

## Owner revisions (2026-12-19, after the first build)

- **Realism, hybrid.** The intro looked like a cartoon; it is now drawn on canvas in chiaroscuro over real photo textures: a walnut desk (ambientCG Wood060, CC0) and one scan of old paper (Wikimedia Commons "Old paper6.jpg", public domain). Credits in `client/public/textures/README.md`.
- **One paper everywhere.** The intro's sheet, the scroll's rollers, the page, every card and the intro stage after the zoom are the same scan, aligned to the viewport; no second shade of paper.
- **Period details only.** Nothing modern on the public site: the about card is sealed with red wax (no paper clip); tabs are ink rules, not pills; arrows are plain, not round buttons; photos sit in ink frames, square; ratings read `4.9/5` (no star glyph); tags and tools are ink words, not chips; the nav mark is toned as a print.
- **One filter on every picture.** All public `<img>` are toned like an old print by candlelight (`sepia .45, saturate .68, contrast 1.06, brightness .95`, base layer in `globals.css`); admin is untouched.
- **Capitals.** Every sentence, paragraph and label opens with a capital letter (supersedes the lowercase labels above, e.g. `Light the candle`, `Write a letter`). Database labels are capitalised at display (`lib/cap-first.ts`); mid-sentence words and diagram point letters (a, b, c) stay lowercase.

## Left to the builder

Exact drawing of desk, candle, scroll and quill; light technique (canvas vs SVG) and flicker maths; zoom/unroll/writing timings (whole intro after the second click ≈ 4–6 s); the Hello letterforms (a quill path, in the Tangerine spirit); sound files or synthesis recipes and volumes; paper texture; exact sizes and breakpoints of each layout; how the panel morph adapts to paper; how the chapter tones vary.

Calls I made without asking (owner can overrule): prompt wording `light the candle` / `unroll the scroll`; scroll is locked after the first click until `Hello` is written; skipping by scroll before the first click; fire keeps burning quietly on the home page; mute toggle in the nav, remembered; page-shift debounce; `/contact` page kept with the form, linked from `write a letter`; the sheet appears on blog pages too; titles become sentence-case script (end of uppercase titles); IM Fell kept for Italian notes only; chapter art hidden below 768px; the wax seal shows an `H`.
