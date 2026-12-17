---
name: review-blog-change
description: Review a hieublog diff, branch, or PR with the repo's review lenses (TypeScript quality, security, performance, architecture, simplicity) and its key code patterns. Use when asked to review a change, self-review before committing or opening a PR, or check a branch against hieublog conventions. Read-only unless the user asks for fixes.
metadata:
  internal: true
---

# Review a hieublog change

Ported from `compound-engineering.local.md`. A standalone review is read-only: report findings; do not edit, commit, push, or request reviewers unless asked.

## Context

npm-workspaces monorepo: React 18 + Vite SPA (`client/`), Koa API on Firestore (`server/`), deployed to Vercel as static `client/dist` + one serverless function `api/[...slug].ts`. Content is Markdown in Firestore, edited with Tiptap in the admin.

## Scope the diff

```bash
git status --short --branch
git diff --stat master...HEAD      # committed on the branch
git diff --stat                    # uncommitted
```

Several Orca worktrees share this repo; review only what the user scoped.

## Lenses

Review the diff once per lens; report only findings with evidence (file:line):

1. **TypeScript quality** — no `any` where `unknown` + a guard works; client/server shared shapes (`client/src/lib/types.ts` vs `server/src/types.ts`) changed together; names from the domain (post, draft, slug, admin).
2. **Security** — start from the trust-boundary table in `SECURITY.md#threat-model`. Every `/api/admin/*` route has `requireAdmin`; public endpoints never leak `status: 'draft'` posts; validators trim/limit all user input (contact form, post fields); uploads restricted by `middleware/upload.ts`; admin identity decided only server-side from a verified Google ID token (`lib/google-id-token.ts` audience check + verified email equal to `lib/admin.ts`), never by the client; JWT cookie flags (`httpOnly`, `secure` outside dev, `sameSite: strict`); no secrets from `server/.env` / `server/secrets/` in code, logs, fixtures, or `client/` (anything `VITE_*` ships to browsers); Markdown rendering does not enable raw HTML; `firestore.rules` stays deny-all for clients.
3. **Performance** — Firestore reads: no N+1 per post, queries use an index that exists in `firestore.indexes.json`; list endpoints return summaries not full content; heavy client code (Tiptap, editor routes) stays lazy-loaded — compare `npm run build:client` chunk sizes when deps change; images go through Cloudinary URLs.
4. **Architecture** — server layering `routes -> controllers -> services -> repositories`, only repositories touch collections; all client HTTP via `client/src/lib/api.ts`; no client<->server imports; `.js` suffixes on server imports; tests never touch `hieublog-local`.
5. **Simplicity** — smallest complete change; no speculative options, unused props, or dead branches; reuse `PageHeader`, `Card`, `PostArticle`, `MarkdownContent` instead of parallel copies.

## Key patterns to check

- Errors: `throw httpError(status, msg)`; no manual `ctx.status = 500`.
- Firestore `Timestamp` converted to ISO strings in controllers before leaving the API.
- UI: theme tokens from `globals.css`, sentence case copy, `.impeccable.md` tone; UI change accompanied by a screenshot (`verify-blog`).
- Tests: a behavior change has a focused vitest/supertest case; client tests mock `@/lib/api`.
- Prior fixes in `docs/solutions/` often name the exact failure mode; decisions in `decisions.md` should not be silently reversed.

## Output

Findings ordered by severity, each with location, why it matters, and a concrete fix. State what the review did not cover (no browser run, no prod check, tests not run, etc.).
