# Changelog

User-visible and operator-visible changes. Newest first. Add a line under `[Unreleased]` in the same change that ships it.

## [Unreleased]

### Added

- Admin post editor rebuilt on Tiptap v3 with Markdown in/out and a Write/Preview toggle; ⌘S saves. Preview uses the same article component as the public page.
- Shared `PageHeader` / `SectionHeader`, `PostArticle`, and `MarkdownContent` components.
- Local dev admin sign-in: a "sign in (local dev)" button on `/admin/login` (`POST /api/auth/dev`), only against the Firestore emulator and never in production.
- Home intro editable at `/admin/intro` (`site/intro`: badge, heading, 1–5 slides, up to 4 stats); the hero body is a horizontal slider (labels, arrows, ←/→, swipe; no autoplay) with default slides about me, study and work; each slide can carry an image, shown in a photo column beside the text that cross-fades with the active slide (above the text on mobile) (defaults: Hoàn Kiếm Lake and Hanoi University photos, both CC0, and the AOV app screenshot). Work projects link to their Shopify App Store listings ("app store").
- `/contact` links to the real Gmail, GitHub (`hieuthunhat`), LinkedIn (`tronghieu13`) and X (`@hieuthu1st`) with their logos and handles, replacing the placeholder mail/GitHub/Twitter icons; a failed send names the email address.
- Projects in Firestore (`/api/projects`, `/admin/projects`, GitHub enrichment, `npm run seed:projects`); the home page shows work experience and personal projects with images.
- GitHub Actions CI: typecheck, build, client tests, emulator-backed server tests.
- Vercel Web Analytics.
- Agent harness: `AGENTS.md`, repo skills in `.agents/skills/` (verify, review, add endpoint, add content type), git hooks, `agent:preflight`, unicode safety check, project docs (architecture, contributing, deployment, security, concepts).

### Changed

- Consistent layout pass: equal-height post cards, left-aligned sections, centered article and contact columns, theme tokens instead of hard-coded blues, fixed-width status badges.
- Editor route is lazy-loaded (main bundle ~1005 kB -> ~443 kB).
- Server tests use their own emulator project (`hieublog-test`) and no longer wipe local dev data.

### Removed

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
