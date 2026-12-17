## Summary

<!-- What this PR does and why -->

## Type of change

- [ ] Bug fix
- [ ] New feature
- [ ] UI / design polish
- [ ] Refactor / cleanup
- [ ] Docs
- [ ] CI / build / deploy

## Affected areas

- [ ] Public pages (home, blogs, blog detail, contact)
- [ ] Admin (login, dashboard, editor, uploads)
- [ ] API (`server/`, `/api/*`)
- [ ] Firestore (schema, rules, indexes, seed)
- [ ] Vercel config

## Checklist

- [ ] `npm run typecheck`
- [ ] `npm run test:client` and `npm run test:server` (emulator)
- [ ] No secrets committed (`server/.env`, `server/secrets/`, service-account JSON)
- [ ] Client and server types updated together (if API shapes changed)
- [ ] New `where` + `orderBy` queries have an entry in `firestore.indexes.json`
- [ ] UI changes checked in a browser (`verify-blog` skill)

## Screenshots

<!-- Required for UI changes: desktop, and 390px mobile if layout changed. Upload with `gh pr edit <n> --attach`. -->
