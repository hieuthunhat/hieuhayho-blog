# Security

## Reporting a vulnerability

Do not open a public issue. Use GitHub's private reporting: **Security -> Report a vulnerability** on the repository. Include the affected URL or file, steps to reproduce, and impact. This is a personal project; expect a reply within a week.

In scope: the deployed site and API, this repository's code and config. Out of scope: Vercel, Firebase, Cloudinary, and Google platform issues (report to them), social engineering, volumetric DoS.

## Threat model

### Assets

- Admin access (can publish, edit, delete posts; read contact submissions).
- Contact submissions (names, emails, IPs of visitors).
- Secrets: `JWT_SECRET`, Firebase service account, Cloudinary API secret.

### Untrusted inputs

| Input | Where handled | Control |
|---|---|---|
| Contact form body | `validators/contact.validator.ts`, `services/contact.service.ts` | Trim, required fields, email format, length caps; hidden `website` honeypot (filled = answered ok, not stored); 3 messages per client IP per 10 minutes (`rate_limits` collection, IP hashed) |
| Admin reply body | `validators/contact.validator.ts` | Trim, non-empty, 5000-char cap; Markdown rendered to email HTML by `lib/email-html.ts`, where raw HTML is escaped except the palette `<span|mark data-color>` and bare strong/em; sent only to the stored sender address via Gmail SMTP (`lib/mailer.ts`, `GMAIL_APP_PASSWORD` is a secret) |
| Post fields from admin | `validators/posts.validator.ts` | Required fields, `status` enum, `tags` array. Slug format and field lengths are **not** validated yet (admin-only input) |
| Uploaded files | `middleware/upload.ts` | Memory storage, 5 MB cap, jpeg/png/webp/gif only, admin-only |
| Google ID token | `lib/google-id-token.ts` | Signature, audience, issuer, expiry via `google-auth-library`; verified email must equal the admin email |
| Admin cookie | `middleware/require-admin.ts` | HS256 verify with `JWT_SECRET`, `sub === 'admin'` |
| Local dev sign-in `POST /api/auth/dev` | `lib/dev-login.ts`, `services/auth.service.ts` | Issues the admin cookie without Google **only** when `FIRESTORE_EMULATOR_HOST` is set, `NODE_ENV !== 'production'` and `VERCEL` is unset; otherwise 404. The client button exists only in Vite dev builds. Never set `FIRESTORE_EMULATOR_HOST` in a deployed environment |
| Markdown content | `components/blog/markdown-content.tsx` | Rendered by react-markdown without raw HTML; keep it that way |
| URL params (`:slug`) | Repositories | Used as a Firestore doc id only, never in a query string or path elsewhere |

### Trust boundaries

1. Browser -> API: everything from the browser is untrusted; `/api/admin/*` requires the admin cookie.
2. API -> Firestore: Admin SDK with a service account; Firestore rules deny all direct client access, so the API is the only gate.
3. API -> Cloudinary / Google: outbound only, with server-held credentials.
4. Build -> browser: every `VITE_*` variable is public. Never put a secret behind a `VITE_` prefix.

### Known limits

- No rate limiting on `POST /api/auth/google`. Vercel's platform protections are the only throttle. `POST /api/contact` is limited per IP (fixed window), which a botnet with many IPs can still get around.
- No CSRF token: `sameSite: strict` on the admin cookie is the CSRF defense. Do not loosen it to `lax`/`none` without adding one.
- A leaked `JWT_SECRET` lets anyone mint admin cookies. Rotate it (Vercel env + redeploy) if it is ever exposed; rotation logs the admin out everywhere.

## Practices for contributors

- Secrets live only in `server/.env`, `server/secrets/` (both gitignored) and Vercel env vars. Never paste them into issues, PRs, logs, test fixtures, or chat with an agent.
- Tests use fake secrets (`server/test-setup.ts`) and never call Google or Cloudinary for real.
- New admin endpoints go under `/api/admin/` with `requireAdmin`; review with the `review-blog-change` skill's security lens.
- Keep `firestore.rules` deny-all. If the browser ever needs direct Firestore access, that is an architecture change — write a spec first.
- Hidden Unicode is blocked by `npm run check:unicode` (pre-commit and pre-push).
