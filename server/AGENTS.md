# server

Applies to the Koa API under `server/`. Root `AGENTS.md` still applies.

- Layering: `routes/*.routes.ts` (wire path + middleware) -> `controllers/` (parse with `validators/`, shape response, map Firestore `Timestamp` to ISO strings) -> `services/` (logic) -> `repositories/` (only place that touches `lib/firestore.ts` collections).
- New collections get an accessor in `lib/firestore.ts` (`fooCol = () => db.collection('foo')`) and a doc type in `types.ts`.
- Throw `httpError(status, message)` (`lib/http-error.ts`); `middleware/error-handler.ts` renders it. Do not set `ctx.status` for errors by hand.
- Admin routes: `/api/admin/*` + `requireAdmin`. Register every new router in `src/app.ts`.
- Config comes from `process.env` loaded by `dotenv` in `src/index.ts`; tests set env in `test-setup.ts`. Do not add another env loader.
- Tests: supertest against `getTestApp()` in `src/__tests__/`, emulator project `hieublog-test`, wiped before each test. Use `helpers/seed-firestore-test.ts` for fixtures. No live Cloudinary or network calls in tests — `vi.spyOn(cloudinaryLib, 'uploadBuffer')` as `uploads.test.ts` does.
- To add an endpoint, load the `add-api-endpoint` skill.
