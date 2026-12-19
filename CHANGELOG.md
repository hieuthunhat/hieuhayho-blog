# Changelog

User-visible and operator-visible changes. Newest first. Add a line under `[Unreleased]` in the same change that ships it.

## [Unreleased]

### Added

- Notebook site (spec `docs/superpowers/specs/2026-12-19-notebook-site-design.md`): the whole public site is a Renaissance notebook by candlelight. Home opens on a dark study painted on canvas over real textures; `Light the candle` lights it, `Unroll the scroll` opens the parchment and a quill writes `Hello`, then the page settles onto the paper. Scrolling is locked from the first press until `Hello` is written; scrolling before the first press skips the intro; reduced motion shows the paper at rest.
- One sheet of old paper behind every public page and card, held as a fixed layer under the page (not a fixed background, which iOS stretches over the whole page) (`client/public/textures/old-paper.jpg`, Wikimedia Commons "Old paper6.jpg", public domain; desk `walnut.jpg`, ambientCG Wood060, CC0; credits in `client/public/textures/README.md`).
- Sound: candle fire (lit, then a quiet ambient burn), unroll, quill scratch, page shift between sections, all synthesised with Web Audio; no recorded files ship and none is fetched (to use one, put it in `client/public/sounds/` and list it in `SOUND_FILES`, `client/src/lib/sound.ts`). A mute toggle sits in the intro and the nav and is remembered; with reduced motion and no stored choice, sound starts off until the visitor turns it on. On touch, the first tap (not the first press) unlocks sound, and a suspended audio context is resumed by later taps.
- Contact sheet with the full notebook drawing closes every public page; `/contact` keeps the letter form, linked from `Write a letter`.
- Every public picture is toned like an old print (one `img` filter in `globals.css`).

- Home boot: clicks and keys before the bar reaches 100% do nothing; at 100% two buttons, `Vie` / `Eng` (also `V`/`E`, arrows + Enter), start the boot sound and draw `xin chào` or `hello`.
- Home greeting panel: a portrait frame (placeholder hatch until `GREETING_PORTRAIT` in `content/default-intro.ts` is set).
- Home notebook journey: from experience on, each chapter's paper ages (white → vellum → ivory → parchment) and gains a procedural Leonardo-style drawing (construction lines, gears, sanguine wash, tempietto, mirror-written Italian notes) that draws in on first view; hidden below 768px, static under reduced motion.
- Home section titles (highlight projects, personal projects, stack, chapters): uppercase Cormorant display titles with an ink reveal and a sanguine underline; more space and a divider between the two project groups.
- Home stack chips link to each technology's site.
- Home contact: "say hello" becomes "Stay Connected", handwritten and cycling through Italiano, Tiếng Việt, Français, Español and Deutsch.
- Footer: a notebook page — the full drawing with the name, tagline, page and social links, a 2022 → 2026 timeline and the colophon handwritten over it; one column below 860px.
- Admin post editor rebuilt on Tiptap v3 with Markdown in/out and a Write/Preview toggle; ⌘S saves. Preview uses the same article component as the public page.
- Shared `PageHeader` / `SectionHeader`, `PostArticle`, and `MarkdownContent` components.
- Editor text color and highlight: separate "Text color" and "Highlight" buttons (fixed 6-color palettes) in the toolbar and selection menu, ⌘⇧H toggles a yellow highlight. Stored in the Markdown as `<span data-color>` / `<mark data-color>`; the public page renders only those palette tags plus bare `<strong>`/`<em>`, and any other HTML stays dropped.
- Local dev admin sign-in: a "sign in (local dev)" button on `/admin/login` (`POST /api/auth/dev`), only against the Firestore emulator and never in production.
- Home v13 sequence: full-bleed greeting → panel → about card → work reveal and experience, followed by the paper project list, sky stack (05), night contact (06) and detailed footer. Reduced motion shows static final states. Scroll-driven stages ease toward the scroll position, the header stays hidden over the greeting and panel, and a fixed section index (about → contact, from 1280px) tracks the current section and stops before the footer.
- Home intro editable at `/admin/intro` (`site/intro`: 1–5 slides with optional images, up to 4 stats; no heading or badge). The old hero, slider and standalone stats components are replaced by the greeting and about card. Work projects link to their Shopify App Store listings ("app store").
- Home greeting opens with a console-style boot bar (`booting hieu.dev` + percent) that stops at 100% on a blinking "press any key" ("tap to start" on touch); the press starts the boot sound and the word draws. Once per page load; scrolling skips it, reduced motion never shows it.
- The boot sound starts from the "press any key" gesture, so browsers no longer block it: `client/public/sounds/boot.m4a` when present, else a synthesised console-boot chime (Web Audio). The shipped `boot.m4a` is the owner-supplied "playstation-2-startup" sample from SampleFocus with 0.55s of leading silence trimmed (PlayStation is a Sony trademark; the recording is not licensed by this project).
- `/contact` links to the real Gmail, GitHub (`hieuthunhat`), LinkedIn (`tronghieu13`) and X (`@hieuthu1st`) with their logos and handles, replacing the placeholder mail/GitHub/Twitter icons; a failed send names the email address.
- Projects in Firestore (`/api/projects`, `/admin/projects`, GitHub enrichment, `npm run seed:projects`); the home page shows work experience and personal projects with images.
- GitHub Actions CI: typecheck, build, client tests, emulator-backed server tests.
- Vercel Web Analytics.
- Admin inbox replies are written in the same rich-text editor as posts (toolbar, colors, images) and sent as a styled HTML email with a plain-text part; the reply is stored as Markdown and shown formatted in the thread.
- Agent harness: `AGENTS.md`, repo skills in `.agents/skills/` (verify, review, add endpoint, add content type), git hooks, `agent:preflight`, unicode safety check, project docs (architecture, contributing, deployment, security, concepts).

### Fixed

- Client-side navigation starts each page at the top; `/contact` no longer opens scrolled down after leaving the long home page.
- Home about card: clicking a slide tab (about me / study / hobby) keeps that slide selected; the scroll used to land a pixel short and fall back to the slide before. The tabs also take clicks as soon as the card has finished revealing.

### Changed

- Type: Tangerine (display) and Kalam (reading) replace Geist, Cormorant, Dancing Script and Italianno; all copy is English without Vietnamese diacritics.
- Period details only: the about card is sealed with red wax; pill tabs, round arrow buttons, chips and rounded photos become ink rules, plain arrows, ink words and ink frames; ratings read `4.9/5`; blog covers carry a wax seal instead of tape.
- Every sentence, paragraph and label opens with a capital letter (nav, tabs, captions, tags, form labels, footer, whose pages are numbered I–IV).

- Home about card: a longer "about me", study and hobby as tight bullet lists (`- ` lines in an intro body render as a list), the HANU experience row uses the study wording, and tabs jump instantly with a shorter scroll stretch and a faster slide transition.
- Home contact chapter is parchment with sepia ink instead of night blue.
- Home content refresh: a shorter "about me" slide; the "study" slide adds what HANU taught (DSA, app development, database design, AI) over a brighter campus-gate photo; the third slide is now "hobby" (psychology books, coding for fun, history). The NodeJS Developer role at Avada runs 2025 — 2026 and lists what it covered (features end to end, feature and database design, Shopify integrations, support tickets); the three Avada projects end Dec 2026. Project names link to the app or live site, replacing the separate "app store"/"live" links. The stack card keeps Koa, GraphQL, Spring Boot (new), Firebase, PostgreSQL, React and an AI row without Codex, OpenAI or Gemini. `/contact` and the home contact section list a phone number.
- Logo: the "H" placeholder in the header and footer and Vite's default favicon are replaced by the hieu.dev mark (a figure writing at a desk, flat blue screen-print). The full-size mark is at `/brand/logo.svg`.
- Home: stack chips no longer show project counts, the contact section lists the email once, and the footer drops its "on this page" column.
- Consistent layout pass: equal-height post cards, left-aligned sections, centered article and contact columns, theme tokens instead of hard-coded blues, fixed-width status badges.
- Editor route is lazy-loaded (main bundle ~1005 kB -> ~443 kB).
- Server tests use their own emulator project (`hieublog-test`) and no longer wipe local dev data.

### Removed

- The boot bar, `Vie`/`Eng` choice and boot sound (`boot.m4a`), replaced by the candle intro.

- `@uiw/react-md-editor`.

## 2026-12-17

### Changed

- Admin sign-in is Google Sign-In for one hard-coded account; the email/password login and `ADMIN_EMAIL` / `ADMIN_PASSWORD` env vars are gone.
- Vercel: `/api/*` is rewritten to a single Koa function (`api/index.ts`) built as ESM.
- Client `.env*` files are no longer tracked.

### Added

- Production Firestore config: `.firebaserc` alias `prod`, deny-all `firestore.rules`, `firestore.indexes.json`.

## 2026-05-25

### Added

- Vercel deployment: static client plus same-origin serverless Koa API.
- `npm run dev` starts emulator, API, and client together.

## 2026-05-12

### Added

- Admin area: email/password login (later replaced), dashboard with delete, Markdown post editor with cover upload.
- Client talks to the real API; mock API removed.

## 2026-05-11

### Added

- Koa API on Firestore: public posts (published only), admin posts CRUD with slug rename, Cloudinary uploads (5 MB, images only), contact submissions, JWT cookie auth, seed script.

## 2026-05-07

### Added

- Public site: home (hero, stats, work grid, tools, contact CTA), blog list, blog detail with Markdown, contact page; blueprint dot-grid design.
