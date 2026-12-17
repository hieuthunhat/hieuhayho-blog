---
name: add-content-type
description: Add a new hieublog content type or Firestore collection end to end — collection accessor, types, rules/indexes, seed data, API endpoints, admin UI, public page, and docs. Use when adding something like projects, tools, testimonials, or any new collection, or when moving hard-coded client content (e.g. client/src/content/*) into Firestore.
metadata:
  internal: true
---

# Add a content type

## Before building

- Confirm with the user what the public page shows and what the admin edits. Write the field list down (name, type, required, who sees it).
- Check `docs/superpowers/specs/` and `decisions.md` — a spec may already define it (e.g. the projects/CI spec).
- Decide: is it Markdown (reuse Tiptap + `MarkdownContent`) or plain fields?

## Steps

1. **Collection** — `server/src/lib/firestore.ts`: `export const fooCol = () => db.collection('foo')`. Doc type in `server/src/types.ts` (Firestore `Timestamp` for dates).
2. **Indexes** — any `where` + `orderBy` on different fields needs an entry in `firestore.indexes.json`. The emulator does not enforce indexes, so prod can fail where tests pass — add it up front.
3. **Rules** — `firestore.rules` stays deny-all for clients (all access goes through the Admin SDK). Do not open client access.
4. **API** — follow the `add-api-endpoint` skill: public read route(s) that hide unpublished items, admin CRUD under `/api/admin/foo` with `requireAdmin`.
5. **Seed** — add sample docs to `server/src/scripts/seed-firestore.ts` and fixtures to `server/src/__tests__/helpers/seed-firestore-test.ts`.
6. **Client types + api** — `client/src/lib/types.ts`, `client/src/lib/api.ts`.
7. **Admin UI** — `client/src/routes/admin/` + `components/admin/`; reuse `Card`, `Input`, `Textarea`, `Button`, `ImageUploader`, and `RichTextEditor` if Markdown. Lazy-load heavy routes in `App.tsx`.
8. **Public UI** — route in `client/src/routes/`, components in `components/<area>/`, `PageHeader` for the title, loading `Skeleton`, empty and error states.
9. **Docs** — one line in `decisions.md` for any non-obvious choice.

## Verify

- `npm run test:server`, `npm run test:client`, `npm run typecheck`.
- `npm run seed` into the emulator, then a browser check of the public page and the admin form with the `verify-blog` skill (create -> appears publicly; draft -> hidden).
- Production steps (deploy indexes/rules with `--project prod`, seed prod) only when the user asks.
