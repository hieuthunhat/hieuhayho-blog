---
module: deploy
component: vercel.json, api/index.ts, api/package.json
problem_type: routing-and-module-format
tags: [vercel, koa, esm, rewrites]
date: 2026-12-17
---

# Production `/api/*` returns `index.html`, then the function crashes with `ERR_REQUIRE_ESM`

## Symptom

1. Every `/api/*` request on Vercel answered with the SPA's `index.html`; Firestore was never reached.
2. After routing was fixed, the function crashed with `ERR_REQUIRE_ESM`.

## Root cause

1. The SPA catch-all rewrite matched before the dynamic `api/[...slug]` function, and the function exported a Koa instance instead of a `(req, res)` handler.
2. The root `package.json` is CommonJS, so `api/index.ts` was emitted as CJS and could not `require` the ESM server code.

## Fix

- `api/index.ts` exports `buildApp().callback()` (commit 6e844ad).
- `vercel.json` rewrites `/api/(.*)` -> `/api` **before** the `/(.*)` -> `/index.html` fallback.
- `api/package.json` = `{ "type": "module" }` (commit f70b3bc).
- `functions."api/**/*.ts".includeFiles = "server/**"` so the server source ships with the function (commit adf510c).

## How to avoid next time

After touching `vercel.json` or `api/`, run `npx vercel build` (or `vercel dev`) and curl `/api/health`, `/api/posts`, `/api/auth/me` against it before pushing. A JSON `/api/health` proves the routing; an HTML response means the rewrite order is wrong again.
