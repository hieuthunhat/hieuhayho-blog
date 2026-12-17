# Home greeting and scroll opening — design

Status: **approved (v13)**, 2026-12-17. Plan:
[`docs/superpowers/plans/2026-12-17-home-greeting.md`](../plans/2026-12-17-home-greeting.md).

History: the user accepted the v7 morph, asked that scrolling also
step through the about slides (v8), that the slide-3 photo morph into the work heading
with experience shown there, and that work and personal projects be separate (v9), with the project list keeping
master's layout and detail (v10), and the group headings renamed and given a short
description on the same row (v11). v12 changes the panel lines' exit and adds the stack and
contact chapters with master's heading style; v13 adds a detailed footer.
Prototype: `.superpowers/sdd/2026-12-17-admin-intro/greeting-proto/v13.html`.

## Intent

The home page opens with the plain intro chapter: a "Hi, I'm Hiếu" heading, a
two-column slider card, then stats. The user wants the opening to feel like a
crafted edition page, not a template. The greeting should introduce Hiếu, so
the hero heading becomes redundant. The move from "about" into "work" should
feel like part of the same piece. It should not read as a new section.

## Goals

- Run a scroll-driven opening sequence: greeting, then a blue panel, then the about
  card. The about card links to the work grid through a "work." letter transition.
- Keep the about card admin-editable through `/admin/intro` (tabs, images, stats).
- Make the page readable and usable without motion. Reduced motion shows final states.

## Non-goals

- Any 3D, starfield or streak effect. Idea B was rejected; only its night background is kept.
- The flip-board greeting (idea C).
- A new animation dependency. The prototype is plain rAF + scroll progress and so is the build. *(agent's call)*

## Anti-goals

- A scroll-jacked page that traps the reader. Native scroll must keep working,
  the sequence must be skippable by scrolling, and nothing may block reading.
- Horizontal overflow at 390px.
- Blurry full-screen project images.

## Approaches considered (v1–v13)

| Version | Idea | Outcome |
|---|---|---|
| v2–v3 | Eight greeting ideas (dots form a word, shrink on scroll, zoom into a dot, …) | Ideas 1, 4, 6 and 8 kept |
| v4 | A: dots assemble "xin chào", blueprint guides, ink scan. B: night 3D | A chosen. Panel copy "I'm Hiếu / a Software Engineer" added |
| v5 | A/B/C/D side by side (C flip board, D letters as photo windows) | C dropped. B's background kept, its 3D dropped |
| v6 | A on night background, D, light/dark toggle | A = greeting. D moved to the about → work transition |
| v7 | Full flow, including the about-card morph | Morph accepted |
| v8 | Scroll also steps through the about slides | Accepted |
| v9 | Slide-3 photo morphs into "work.", experience under it; work and personal projects split | Accepted (replaces v7's fly-into-the-"o") |
| v10 | Project list back to master's layout and detail | Accepted |
| v11 | "work experience" becomes "highlight projects"; each group heading gets a short description on its row | Accepted |
| v12 | Panel lines push apart only slightly, stay slanted, and ride the morph. Stack and contact added | Accepted |
| v13 | Detailed footer | **approved** |

## The flow (as decided)

### 1. Greeting (section `s1`, ~900svh sticky)

The background is `#04061a` with a light-blue dot grid. The greeting plays on
load, with no scroll needed:

1. Dots assemble "xin chào" (dots have a blue glow).
2. Blueprint guides draw around the word, with a "dấu huyền" callout.
3. An ink scan head prints the word left to right.
4. The word settles at 80% size.

Scroll timeline (`sp` is the greeting timeline; in v8 it runs over the first 40% of `s1`'s scroll, after which the card holds for the slides):

| `sp` | What happens |
|---|---|
| 0–.20 | The camera flies into the blue full stop. Its blue fills the screen and becomes the panel |
| .20–.32 | Panel lines slide in: "I'm Hiếu" from the left, "a Software Engineer" from the right |
| .36–.46 | The lines push apart only a little: l1 about 4vw left, l2 about 8vw right. Each leans outward (skewX ±10°) and **stays**. It does not leave the screen |
| .50–.70 | **Morph**: the lines ride the blue, shrinking with it (uniform scale), and fade only over .60–.70. The blue panel shrinks into the about card's photo frame while the background goes night → paper. The card frame fades in and the content rises |
| .72–.82 | The blue lifts like a curtain to reveal the photo |

### 2. About card (end of `s1`)

The card has no hero heading. It contains:

- a "■ 02 — about" header with a 01/03 counter and ← → buttons
- numbered tabs with a sliding pill
- text that blurs and slides by direction when the tab changes; the first sentence is bold
- photos that clip-wipe in
- a scrambled mono caption ("fig. 01 — …")
- a stats row that counts up when it is revealed

Scrolling drives the slides. Once the card has arrived (about 42% of `s1`), the rest of `s1`
is split evenly between the slides. Each stretch shows one slide, and a thin rail under the tabs fills
with scroll progress. Scrolling up goes back, and the text and photo slide the other way. Tabs, ← →
and arrow keys smooth-scroll to that slide's stretch, so clicking and scrolling always agree. After the last
slide, scroll moves on to "work.". The `s1` height grows with the slide count (about 140svh per slide).

Content comes from the intro model (`slides`, `stats`). `heading` and `badge` are dropped
from the model (see [Intro model](#intro-model)).

### 3. Into work and experience (section `s2`, ~300svh sticky)

1. While `s2` scrolls in, the slide-3 photo (AOV.ai post-purchase, the "work" tab) leaves
   the about card. A fixed overlay travels on a slight arc from the card's photo rect to the
   box of the big "work." word.
2. 0–.06: the part of the photo outside the letters dissolves, so the photo is now seen
   through every letter.
3. .07–.21: each letter wipes, bottom-up, to its own picture:
   - w = checkout upsell
   - o = post-purchase upsell (keeps the carried photo)
   - r = shop sim
   - k = HANU

   Blueprint labels (number and name) appear under each letter. **Only work goes in the
   letters**; personal projects are not shown here.
4. .30–.52: the word shrinks to the top-left and becomes the section heading.
5. .46+: a "03 — experience" list rises under the heading. Each row has years, role,
   organisation, one line and tags. The rows:
   - 2025 — now, NodeJS Developer, Avada Group · AOV.ai
   - 2022 — now, Software Engineering, HANU

   *(Drawn from the slide text and project data; kept in `content/experience.ts`.)*

### 4. Project list: master's layout, two heading changes

Below `s2`, the list is master's `work-grid.tsx` as it is. The user likes that layout and the
detail it shows. It has:

- Two groups by `kind`, each with a two-column grid (one column under 768px):
  - **highlight projects** (`work`). Renamed from "work experience". Description:
    "Shipped as a NodeJS Developer at Avada Group — apps Shopify merchants run their stores on."
  - **personal projects** (`personal`). Description: "Built on my own time — to learn
    something, or because I wanted it to exist."

  The description sits on the same row as the heading, right-aligned with a max width of about 420px.
  Under 560px it stacks below the heading.
- `ProjectCard` with:
  - a 2:1 image (or the shape block)
  - the name
  - role · company for work projects
  - the period (`formatPeriod`)
  - GitHub stars, when there are any
  - the summary
  - the highlights
  - tag badges
  - live / app store / code links

The cards are not redesigned. The new sequence ends where this list begins. The personal-project images are
GitHub social cards; better screenshots are a content task and not part of this work.

### 5. Stack and contact (master's chapter heading)

Both use master's `ChapterSection` heading unchanged:

- a mono "04 / stack" label
- a title at `clamp(3.5rem, 11vw, 8.5rem)`, weight 500, tracking-tighter, whose letters rise out of a mask with a 45ms stagger
- a node and a blueprint rule that draws
- a lede

The page tone is also master's: sky for stack, night for contact. *(The prototype gives each
section its own background; the site keeps the fixed page tint.)*

- **Stack** (`tools-card.tsx`). Master's list (Figma, Framer, Webflow…) is designer
  placeholder copy. It is replaced by one card with a row per area, each tool a chip
  showing how many projects use it, counted from project `tags`:
  - backend: Node.js, Koa, Express, GraphQL, Spring Boot
  - data: Firebase, PostgreSQL, Weaviate
  - frontend: React, TypeScript, Polaris, Tailwind
  - shopify: Shopify Functions, Checkout UI Extensions, Liquid
  - ai: Claude, Codex, Agent orchestration, MCP, RAG, OpenAI, Gemini

  Lede: "What I actually ship with — counted from the projects above."
- **Contact** (`contact-cta.tsx`), on the night tone:
  - a large mail link
  - GitHub, LinkedIn and X rows from `content/socials.tsx`
  - a side card with "open the contact form →" (`/contact`) and the Hà Nội local time

  The lede uses the non-freelance copy: "Questions, ideas, or just want to talk shop — I read every message."

### 6. Footer (`components/layout/footer.tsx`)

The footer replaces the one-line "© 2026 hieu.dev · made with care". It sits on the night tone,
continuing from contact. It has four columns (two under 860px, with the brand full width):

- **Brand:** the H logo, "hieu.dev", a one-line intro, and "back to top ↑".
- **Pages:** home, **projects** (a dedicated, more detailed projects page, *to be built later*;
  until then it is rendered as plain text with a "soon" pill, not a link, so it never 404s),
  blog (`/blogs`), and contact (`/contact`).
- **On this page:** 01 xin chào, 02 about, 03 work, 04 stack, 05 contact. These are anchors
  into the home chapters.
- **Elsewhere:** GitHub, LinkedIn, X and Email, from `content/socials.tsx`.

Under the columns is a giant soft-filled "hieu.dev" wordmark with a blue middle dot, cut off by
the bottom bar. The bar holds "© 2026 Nguyễn Trọng Hiếu · made with care" and "vol. 01 · Hà Nội" with the local time.

The footer stays site-wide. The "on this page" column renders only on `/`; elsewhere the
grid has three columns. *(Agent's call.)*

## Constraints

- No animation libraries are installed, and none is added. Use `requestAnimationFrame`, sticky stages and
  `getBoundingClientRect` progress, as in the prototype.
- `client/` rules apply: all data through `api.ts`, and shared types duplicated in
  `client/src/lib/types.ts` and `server/src/types.ts`.
- Project images in `client/public/projects/*.jpg` are 800px wide. That is enough: the v9
  carry lands on the "work." word box, which stays under 1000px wide, so nothing is shown
  full screen. No larger sources are needed.
- **Reduced motion** (`prefers-reduced-motion: reduce`):
  - Sections collapse to their natural height.
  - The greeting shows "xin chào." in its final state.
  - The panel is skipped (or shown statically), and the about card shows directly.
  - "work." shows as a static header above the grid.
  - Counters show final values.
- **Mobile (390px):**
  - "xin chào" and "work." become too small on one line. Break "xin / chào." onto
    two lines, and render "work." at full width with the letters as windows.
  - The about card text is clamped, with tabs still switching.
  - Sticky heights shrink (about 100svh per slide on touch) so the sequence doesn't feel endless.
  - Reduced motion: the slides are ordinary click-through tabs and scroll does not drive them.

## Mapping onto the code

| Prototype part | Where it goes |
|---|---|
| `s1` greeting → panel → morph | New `greeting.tsx` (stage, scroll timeline, about-card host) + `greeting-canvas.ts` (dots, guides, ink scan). Rendered before `<Chapters />`, not as a chapter |
| About card | New `about-card.tsx` (tabs/pill, rail, blur text, wipe photos, caption, bold lede, count-up stats). `hero.tsx`, `intro-slides.tsx`, `stats.tsx` and `intro.tsx` are deleted once unused |
| `s2` photo → "work." → experience | New `work-reveal.tsx`; experience rows in `content/experience.ts` |
| Project list | `work-grid.tsx`: rename the `work` group title and add a `lede` to `GROUPS`, rendered on the heading row; cards unchanged; renders after `work-reveal`. Update the `work-grid.test.tsx` heading assertions |
| Night background | The greeting stage paints its own `#04061a` background; `chapters.tsx` keeps its four tones (see [Page tone](#page-tone)) |
| Hero heading and badge | Removed, see [Intro model](#intro-model) |

## Decided (was open)

1. The greeting word ("xin chào") and panel lines stay in code. They are tied to the dot layout.
2. No 2000px originals are needed (see Constraints).
3. The stack list is as in v13. The ai row is Claude, Codex, Agent orchestration, MCP, RAG,
   OpenAI, Gemini. A tool that no project tags shows no count.
4. The home contact lede is the non-freelance copy. The `/contact` page subtitle is out of
   scope. The about text is admin content and stays as saved. The panel says "a Software Engineer".

## Architecture and contracts

These are the agent's calls. They exist so that the parallel tasks in the plan can be built
in separate worktrees and fit together without talking to each other.

### Intro model

`IntroInput` becomes `{ slides: IntroSlide[]; stats: IntroStat[] }`. Both `heading` and `badge`
are dropped. They were hero copy that the greeting replaces, and the new card renders neither.
The change touches both `types.ts` files, `intro.validator.ts` (no `heading` requirement),
the admin form, `default-intro.ts`, and the three intro tests. Stored documents that still
carry `heading`/`badge` are fine: the repository maps only the known fields on read
(the builder checks this and strips them if not).

The home page keeps one `h1`. It is the greeting, with the accessible name
"xin chào — I'm Hiếu, a Software Engineer"; the drawn word is `aria-hidden`.

### Home layout

- `RouteArea` sets `data-layout=full` on `/` too, so `<main>` drops its container and the
  stages run full bleed. `Chapters` gets its own `mx-auto max-w-7xl px-8` wrapper.
- The page is, top to bottom:
  1. `<Greeting />` (`s1`): greeting, panel, morph, then `<AboutCard />` driven by scroll.
  2. `<WorkReveal />` (`s2`): the carried photo, "work.", experience.
  3. `<Chapters />` with three chapters:
     - `chapter-work`: paper tone, no title, content `<WorkGrid />`
     - `chapter-stack`: sky tone, number `04`, content `<ToolsCard />`
     - `chapter-contact`: night tone, number `05`, content `<ContactCTA />`
- `Chapter` gains an optional `number` (a string like `"04"`). The mono label and the side
  index use it when set, and fall back to the position otherwise.
- Section ids for the footer's "on this page": `xin-chao` (greeting), `about` (about card),
  `work` (work reveal), `chapter-stack`, `chapter-contact`.

### Page tone

- `Chapters` owns the fixed page tint and `data-page-tone` while a chapter is in view.
- The stages paint their own backgrounds. While the greeting is dark (before the morph ends),
  it sets `data-page-tone=dark` on `<html>`, and clears it when the background has turned
  to paper. `Chapters` only writes `data-page-tone` while one of its chapters is active, so
  the two never fight: the stages sit above the chapters on the page.
- The nav is unchanged. Stage heights use `calc(100svh - var(--nav-h))` for the sticky
  frame, with `--nav-h` = the nav's rendered height (4rem).

### Shared foundation

Built first, then frozen:

- `client/src/lib/scroll-stage.ts`
  - `clamp(v, lo = 0, hi = 1)`, `lerp(a, b, t)`, `ease(t)` (easeInOutCubic), `range(p, a, b)` = `clamp((p - a) / (b - a))`
  - `useScrollProgress(ref)`: 0 when the element's top meets the viewport top, 1 when its
    bottom meets the viewport bottom; updated on scroll and resize through one
    `requestAnimationFrame`; returns `0` before mount
  - `usePrefersReducedMotion()`: a `matchMedia` hook, `false` when `matchMedia` is missing
- `client/src/lib/use-intro.ts`: `useIntro(): IntroInput | null`, the saved intro or
  `defaultIntro` (the fetch now in `intro.tsx`)
- `client/src/lib/use-projects.ts`: `useProjects(): Project[] | null`, one shared
  `api.projects.list()` promise per page load with the `seedProjects` fallback on empty or error
  (the logic now in `work-grid.tsx`). Used by `WorkGrid`, `ToolsCard` and `WorkReveal`.
- `client/src/components/home/about-card.tsx`, a stub with the final props:

  ```ts
  type AboutCardProps = {
    intro: IntroInput;
    active: number;              // slide index
    onSelect: (i: number) => void; // tab, ← →, arrow keys
    railProgress: number;        // 0–1 within the active slide's stretch
    revealProgress: number;      // 0–1, card content rise + stats count-up trigger
    photoRef?: React.Ref<HTMLDivElement>; // the photo frame, for the morph target
  };
  ```

### Carry contract (about card → work reveal)

`WorkReveal` never imports the card. The card marks the active slide's photo element with
`data-carry-source` and `data-carry-src="<image url>"`. When `s2` starts, `WorkReveal` reads
`document.querySelector('[data-carry-source]')` for its rect and src. If there is none
(reduced motion, no image), it skips the carry and fades the letters in.

### Letter images

The "o" keeps the carried photo (the last slide's image). The other letters, in order w, r, k,
take the `kind: 'work'` projects' images in their list order, skipping the carried one, then
the intro slides' images from last to first. Missing images fall back to the blue block. With
today's data this gives w = checkout, r = shop sim, k = HANU.

### Small rules

- Stats count-up: parse each value with `/^(\D*)([\d.,]+)(.*)$/` and count the number part,
  keeping prefix and suffix. A 4-digit value from 1900–2100 (a year) scrambles its digits
  instead of counting. A value that does not match is shown as is.
- Experience rows live in `client/src/content/experience.ts` (static, typed).
- Stack groups live in `client/src/content/stack.ts`. Counts come from project `tags`,
  matched case-insensitively.
- jsdom has no canvas: guard `getContext('2d')` returning null and render the static state.
- Reduced motion renders every final state with no canvas animation and no sticky stages.

## Left to the builder

- Easing curves, exact `sp` breakpoints, and dot counts, all matched by eye against the prototype.
- How the dot/ink layers are drawn (canvas or SVG; the prototype uses one layout for all layers).
- Verification:
  - vitest for reduced-motion rendering and the tab/counter logic
  - `npm run typecheck`
  - verify-blog browser screenshots at 1280×800 and 390×844, checking for no JS errors and `overflowX` 0
