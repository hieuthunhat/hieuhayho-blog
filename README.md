# hieublog

Personal portfolio and blog: a public site (home, blog, contact) and a small admin for writing posts. React + Vite on the front, a Koa API on Firestore behind it, deployed to Vercel as one project.

- Architecture: [ARCHITECTURE.md](ARCHITECTURE.md)
- Working on the code (setup, checks, PRs): [CONTRIBUTING.md](CONTRIBUTING.md)
- Deploying (Vercel, Firebase, Cloudinary, Google Sign-In): [DEPLOYMENT.md](DEPLOYMENT.md)
- Agent rules and skills: [AGENTS.md](AGENTS.md), `.agents/skills/`
- Glossary: [CONCEPTS.md](CONCEPTS.md) · Security: [SECURITY.md](SECURITY.md) · Changes: [CHANGELOG.md](CHANGELOG.md)
- Design: [docs/SPEC.md](docs/SPEC.md), [.impeccable.md](.impeccable.md) · Decisions: [decisions.md](decisions.md)

## Stack

| Part | Tech |
|---|---|
| Client (`client/`) | React 18, Vite, TypeScript, Tailwind CSS v4, shadcn/ui, lucide-react, Tiptap v3 (admin editor), react-markdown (public rendering) |
| API (`server/`) | Koa, `@koa/router`, `firebase-admin` (Firestore), Cloudinary, `google-auth-library`, JWT cookie |
| Data | Cloud Firestore (prod project `hieublog-6d1a4`), Firestore emulator locally |
| Hosting | Vercel: static `client/dist` + one Node function `api/index.ts` |
| Tests | Vitest + Testing Library (client), Vitest + supertest on the emulator (server) |

## Quick start

Requires Node 22 (`.nvmrc`), Java (for the Firestore emulator), and `firebase-tools` (`npx firebase-tools` works).

```bash
npm ci                                   # also installs git hooks (.husky)
cp server/.env.example server/.env       # fill JWT_SECRET; leave FIRESTORE_EMULATOR_HOST=localhost:8080
cp client/.env.example client/.env       # VITE_API_BASE=http://localhost:4000; leave VITE_GOOGLE_CLIENT_ID empty
npm run dev:emu                          # terminal 1: Firestore emulator on :8080 (UI on :4500)
npm run seed                             # once: four sample posts into the emulator
npm run dev                              # or everything at once: emulator + API :4000 + client :5173
```

Open http://localhost:5173. Admin is at `/admin`: Google Sign-In, only the account in `server/src/lib/admin.ts` gets in, and it is configured for production only. Locally the login page shows "not configured"; to work on admin screens, mint a cookie on an isolated stack with the [verify-blog](.agents/skills/verify-blog/SKILL.md) skill (`blog-verify.sh admin-cookie`).

## Scripts (root)

| Script | Does |
|---|---|
| `npm run dev` | Emulator + API + client together (`concurrently`) |
| `npm run dev:emu` / `dev:server` / `dev:client` / `dev:api` | One piece at a time |
| `npm test` | Server then client tests |
| `npm run test:server` | API tests (needs the emulator on :8080) |
| `npm run test:client` | Client tests |
| `npm run typecheck` | `tsc` for client and server |
| `npm run build:client` / `build:server` | Production builds |
| `npm run seed` | Seed sample posts into whatever Firestore `server/.env` points at |
| `npm run check:unicode` | Scan sources for hidden/bidi Unicode |
| `npm run agent:preflight -- --mode review\|tests\|repair` | Readiness check before working |

## Layout

```
client/            React SPA (routes/, components/{home,blog,admin,layout,ui}/, lib/)
server/            Koa API (routes -> controllers -> services -> repositories), scripts/seed-firestore.ts
api/index.ts       Vercel function wrapping server/src/app.ts
firestore.rules    deny-all for browsers (all access via the Admin SDK)
docs/              SPEC, specs/plans (docs/superpowers), solved problems (docs/solutions)
.agents/skills/    repo skills for coding agents (symlinked into .claude/skills)
.husky/            git hooks
scripts/           repo tooling (preflight, unicode check)
```
