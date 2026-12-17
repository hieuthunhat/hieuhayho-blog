# Admin login via Google Sign-In — design

**Status:** approved 2026-12-17 (short design, small change).

## Intent
Drop the email/password admin login (`ADMIN_EMAIL` / `ADMIN_PASSWORD` env vars). The only admin is
the Google account `hieunguyentrong520@gmail.com`, hardcoded in source. Anyone else who signs in
with Google is refused.

## Approaches considered
1. **Google Identity Services (GIS) + server-side ID-token check** — *picked.* Browser renders the
   Google button, gets an ID token, POSTs it to Koa; Koa verifies it with `google-auth-library`
   and issues the existing JWT cookie. Keeps the "client never imports firebase" rule; tiny diff.
   Needs one OAuth Client ID created in Google Cloud Console.
2. Firebase Authentication (`signInWithPopup` + `firebase-admin` `verifyIdToken`). Easier console
   setup, but adds the Firebase client SDK (~50 KB) and breaks the no-firebase-in-client rule.

## Design
- **Server**
  - `server/src/lib/admin.ts`: `ADMIN_EMAIL` constant.
  - `server/src/lib/google-id-token.ts`: `verifyGoogleIdToken(idToken)` → `{ email, emailVerified }`,
    audience = `GOOGLE_CLIENT_ID` (falls back to `VITE_GOOGLE_CLIENT_ID`, so Vercel needs one var).
  - `POST /api/auth/google { credential }` replaces `POST /api/auth/login`.
    400 missing credential · 401 token invalid · 403 verified-but-not-admin (or unverified email) ·
    200 + JWT cookie on success. `/me` and `/logout` unchanged.
- **Client**
  - `client/src/lib/google-identity.ts`: loads the GIS script once.
  - `LoginForm` renders the Google button instead of the form; `useAuth().login(credential)`.
  - `VITE_GOOGLE_CLIENT_ID` env; a clear message is shown when it is missing.
- **Tests:** server auth tests mock `verifyGoogleIdToken`; other admin tests mint the cookie with
  `signAdminToken()` instead of logging in. Client tests mock the GIS loader.

## Left to the builder
Button styling (GIS standard button, outline theme), copy of error messages.
