# Deployment

Production = one Vercel project serving the static client and the Koa API as a function, backed by Firebase project `hieublog-6d1a4`, Cloudinary for images, and Google Identity Services for admin sign-in. Architecture: [ARCHITECTURE.md](ARCHITECTURE.md#2-deployment-topology).

Deploying, changing Vercel env vars, deploying Firestore rules/indexes, and seeding production are owner actions — agents do them only when asked in the current conversation.

## 1. Accounts and one-time setup

| Service | What to create | Produces |
|---|---|---|
| Firebase (personal Google account, not a work account) | Project `hieublog-6d1a4`, Firestore `(default)` in `nam5`, a service account key (Project settings -> Service accounts) | Service account JSON |
| Google Cloud Console (same project) | OAuth 2.0 Client ID, type *Web application*; Authorized JavaScript origins: `https://hieuhayho-blog-client.vercel.app` (add preview domains if previews need sign-in; localhost is not needed — dev has no Google login) | Client ID |
| Cloudinary | Free account; a folder name for this site | Cloud name, API key, API secret |
| Vercel | Import the GitHub repo; Framework *Other*; leave build settings to `vercel.json` | Domain |

Locally, keep the service account at `server/secrets/firebase-service-account.json` (gitignored).

## 2. Vercel environment variables

Set for *Production* (and *Preview* if previews should work):

| Variable | Value | Notes |
|---|---|---|
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Whole service-account JSON on one line | Copy with `cat server/secrets/firebase-service-account.json \| pbcopy` (absolute path if not at repo root) |
| `JWT_SECRET` | `openssl rand -hex 48` | Unique to prod; rotate if ever shown anywhere |
| `VITE_GOOGLE_CLIENT_ID` | OAuth Client ID | Used by the client build **and** the API (it falls back to it when `GOOGLE_CLIENT_ID` is unset) |
| `COOKIE_SECURE` | `true` | |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | From Cloudinary | |
| `CLOUDINARY_FOLDER` | e.g. `hieublog` | Keep prod and dev folders separate |

Do **not** set `FIRESTORE_EMULATOR_HOST`, `VITE_API_BASE` (empty = same origin), or `CORS_ORIGIN` (not needed same-origin). `VITE_*` changes only take effect after a rebuild — redeploy after editing them.

## 3. Firestore rules and indexes

```bash
npx firebase-tools deploy --only firestore:rules,firestore:indexes --project prod
```

Never run `firebase use prod`: the default must stay `hieublog-local`, or the emulator starts under the prod id and stops matching `server/.env`.

## 4. Seed production (optional, once)

```bash
cd server
FIRESTORE_EMULATOR_HOST= FIREBASE_SERVICE_ACCOUNT_FILE=./secrets/firebase-service-account.json npm run seed
```

The empty `FIRESTORE_EMULATOR_HOST=` overrides the value in `server/.env` for this one command. Check what the seed script writes before running it against prod.

## 5. Deploy

Vercel deploys every push; `master` is production. Manual: `npx vercel --prod` from the repo root.

## 6. Verify

Production domain: `https://hieuhayho-blog-client.vercel.app`.

```bash
curl -s https://hieuhayho-blog-client.vercel.app/api/health          # {"ok":true}
curl -s https://hieuhayho-blog-client.vercel.app/api/posts | head    # published posts JSON, not index.html
curl -s -o /dev/null -w '%{http_code}\n' https://hieuhayho-blog-client.vercel.app/api/auth/me   # 401 without the admin cookie
```

Then in a browser: home, `/blogs`, a post, `/contact` (submit once), `/admin/login` -> Sign in with Google -> dashboard -> edit and save a draft -> image upload.

Troubleshooting:

| Symptom | Likely cause |
|---|---|
| `/api/*` returns the HTML app | `vercel.json` rewrite order — `/api/(.*)` must come before the SPA fallback |
| Function crashes with `ERR_REQUIRE_ESM` / import errors | `api/package.json` must keep `"type": "module"`; server imports need `.js` suffixes |
| 500 `Set FIREBASE_SERVICE_ACCOUNT_FILE ...` | `FIREBASE_SERVICE_ACCOUNT_JSON` missing or not valid JSON |
| Google button says not configured | `VITE_GOOGLE_CLIENT_ID` missing at build time — set it and redeploy |
| Google sign-in popup errors `origin_mismatch` | Domain not in the OAuth client's Authorized JavaScript origins |
| Sign-in returns 403 | Signed in with a Google account other than the admin email |
| Public list 500 `FAILED_PRECONDITION` | Missing composite index — deploy `firestore.indexes.json` |

## Working against production from local

Only when you mean to:

```bash
cd server
FIRESTORE_EMULATOR_HOST= FIREBASE_SERVICE_ACCOUNT_FILE=./secrets/firebase-service-account.json npx tsx src/index.ts
```

Point a client at it with `VITE_API_BASE=http://localhost:4000`. Anything you save is live data.
