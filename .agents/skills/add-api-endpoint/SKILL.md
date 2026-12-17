---
name: add-api-endpoint
description: Add or change a hieublog JSON API endpoint end to end — Koa route, controller, validator, service, repository, client api.ts wrapper, shared types, and supertest coverage. Use when adding or changing anything under /api/*, or when tempted to call Firestore or fetch directly from a component.
metadata:
  internal: true
---

# Add an API endpoint

Reference slice to copy: the contact feature — `server/src/routes/contact.routes.ts`, `controllers/contact.controller.ts`, `validators/contact.validator.ts`, `services/contact.service.ts`, `repositories/contact.repository.ts`, `__tests__/contact.test.ts`.

## Rules

- Every endpoint lives under `/api/`. Admin-only ones under `/api/admin/` with `requireAdmin` as the first middleware.
- Only repositories touch Firestore collections. Controllers never import `lib/firestore.ts`.
- Validate request bodies in `validators/*.validator.ts`; throw `httpError(400, ...)` with a user-readable message (the client shows it in a toast).
- Return plain JSON: convert `Timestamp` -> ISO string in the controller; never return internal fields (ip, password hashes) to public routes.
- Server imports use `.js` suffixes.
- Vercel needs no change: `api/[...slug].ts` mounts the whole Koa app.

## Steps (write the test first)

1. **Test** — add cases to `server/src/__tests__/<feature>.test.ts` with supertest + `getTestApp()`: happy path, validation 400, auth 401 for admin routes, and a Firestore side-effect assertion via the collection accessor.
2. **Types** — doc + payload types in `server/src/types.ts`; the response shape in `client/src/lib/types.ts`.
3. **Repository** — methods in `repositories/<feature>.repository.ts` (add `fooCol` to `lib/firestore.ts` for a new collection — see the `add-content-type` skill).
4. **Service** — logic in `services/<feature>.service.ts`.
5. **Validator** — `validators/<feature>.validator.ts`.
6. **Controller** — `controllers/<feature>.controller.ts` (parse -> service -> shape `ctx.body`).
7. **Route** — `routes/<feature>.routes.ts`; register the router in `src/app.ts` (`app.use(r.routes()).use(r.allowedMethods())`).
8. **Client** — add a method in `client/src/lib/api.ts` under the right namespace; consume it in the component; mock it in that component's test.

## Verify

```bash
npm run dev:emu                    # if :8080 is not already up
npm run test:server                # or: cd server && npx vitest run src/__tests__/<feature>.test.ts
npm run test:client
npm run typecheck
curl -s localhost:4000/api/<path> | head   # against the running dev stack
```

Report which paths were exercised and which were not (e.g. prod Firestore indexes, Vercel function cold start).
