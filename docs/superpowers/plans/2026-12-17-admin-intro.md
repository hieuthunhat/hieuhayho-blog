# Admin-editable home intro — implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Store the home intro (badge, heading, body, stats) in Firestore, edit it at `/admin/intro`, render it on the home page with a bundled default; link the three work projects to the Shopify App Store.

**Architecture:** One doc `site/intro`. Server slice `routes -> controller -> validator/service -> repository` like projects. Client reads via `api.intro.get()`, falls back to `content/default-intro.ts`.

**Tech Stack:** Koa, firebase-admin, supertest + emulator; React 18, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-17-admin-intro-design.md`

## Global Constraints

- Copy is English, sentence case; default copy exactly as in the spec.
- Stats: 0–4 items, each `{ label: string; value: string }`, both non-empty.
- `client/` and `server/` never import each other; `Intro` type duplicated in both `types.ts`.
- All client HTTP through `client/src/lib/api.ts`. Server imports use `.js`.
- Do not touch `client/src/components/layout/nav.tsx` or `components/admin/post-editor.tsx` (another session's uncommitted work). No commits unless the user asks.

## Review Focus

- `GET /api/intro` with no doc → 404, home shows the default (not blank, not an error).
- Body with blank lines between paragraphs → separate `<p>`s; stray whitespace-only lines dropped.
- Admin saves an intro with 0 stats → stats grid not rendered on home.
- Body/heading empty → 400 with a readable message, form shows it as a toast.
- Unauthenticated `PUT /api/admin/intro` → 401.

---

### Task 1: Server intro API

**Files:**

- Modify: `server/src/lib/firestore.ts` (add `siteCol = () => db.collection('site')`), `server/src/types.ts`, `server/src/app.ts`
- Create: `server/src/{repositories/intro.repository.ts, services/intro.service.ts, validators/intro.validator.ts, controllers/intro.controller.ts, routes/intro.routes.ts}`
- Test: `server/src/__tests__/intro.test.ts`

**Interfaces:**

- Produces: `type IntroStat = { label: string; value: string }`, `type IntroInput = { badge: string; heading: string; body: string[]; stats: IntroStat[] }`, `type IntroDoc = IntroInput & { updatedAt: Timestamp }`. API JSON: `IntroInput & { updatedAt: string }`.
- `GET /api/intro` → 200 intro | 404 `Intro not set`. `PUT /api/admin/intro` (requireAdmin) body `IntroInput` → 200 saved intro.

- [ ] Tests: GET 404 when empty; PUT 401 without cookie; PUT saves (assert `siteCol().doc('intro')` data) then GET returns it; PUT 400 on empty heading, on 5 stats, on stat missing value; body lines trimmed and empties dropped; `badge` optional (empty string allowed).
- [ ] Run `cd server && npx vitest run src/__tests__/intro.test.ts` → FAIL.
- [ ] Implement; validator `parseIntroInput(body: unknown): IntroInput` (heading ≤ 160, body ≥ 1 paragraph, each ≤ 1000, ≤ 4 stats). Public GET sets the same `Cache-Control` as projects.
- [ ] Re-run → PASS.

### Task 2: Client intro (home + admin)

**Files:**

- Modify: `client/src/lib/types.ts`, `client/src/lib/api.ts` (`intro.get(): Promise<Intro | null>` mapping 404→null; `admin.intro.update(input: IntroInput): Promise<Intro>`), `client/src/components/home/hero.tsx`, `client/src/components/home/stats.tsx`, `client/src/routes/home.tsx`, `client/src/App.tsx` (route `/admin/intro`), `client/src/routes/admin/index.tsx` (header button "intro")
- Create: `client/src/content/default-intro.ts` (`defaultIntro: IntroInput`, spec copy), `client/src/components/home/intro.tsx` (fetches, renders `<Hero intro>` + `<Stats stats>`), `client/src/routes/admin/intro.tsx` (form)
- Test: `client/src/components/home/__tests__/intro.test.tsx`, `client/src/routes/admin/__tests__/intro.test.tsx`

- [ ] Tests (home): renders stored heading/body paragraphs/stats; `api.intro.get` → null or reject shows `defaultIntro.heading`; empty stats renders no stats list; buttons "view work" (`#work`) and "read the blog" (`/blogs`).
- [ ] Tests (admin): loads current intro into fields; falls back to default when null; save calls `api.admin.intro.update` with trimmed body split on blank lines and the stats rows; "add stat" disabled at 4.
- [ ] Run `cd client && npx vitest run src/components/home/__tests__/intro.test.tsx src/routes/admin/__tests__/intro.test.tsx` → FAIL; implement; → PASS.

### Task 3: App Store links

**Files:** `server/src/scripts/projects-data.ts`, `client/src/content/seed-projects.ts`, `client/src/components/home/work-grid.tsx`, `client/src/components/home/__tests__/work-grid.test.tsx`

- [ ] Set `links.live` for the three work projects to the spec URLs (both seed files).
- [ ] Test: a project whose `links.live` is on `apps.shopify.com` shows link text "app store"; others keep "live". Implement in `ProjectCard`.
- [ ] `npx vitest run src/components/home/__tests__/work-grid.test.tsx` and `server/src/__tests__/projects-data.test.ts` → PASS.

### Task 4: Verify + docs

- [ ] `npm run typecheck`, `npm run test:client`, `npm run test:server` (emulator up).
- [ ] Browser check (verify-blog): home intro, `/admin/intro` edit → save → home reflects it.
- [ ] `CHANGELOG.md` entry; `CONCEPTS.md`/`ARCHITECTURE.md` mention of `site/intro` if they list collections.
