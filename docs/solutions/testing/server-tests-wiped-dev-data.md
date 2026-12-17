---
module: server
component: server/test-setup.ts
problem_type: test-isolation
tags: [firestore, emulator, vitest]
date: 2026-12-17
---

# Running server tests deletes the posts in the local dev stack

## Symptom

After `npm run test:server`, the local site (emulator-backed) shows no posts until `npm run seed` is run again.

## Root cause

`test-setup.ts` wipes the emulator before each test with a `DELETE .../projects/<id>/databases/(default)/documents`. Tests and dev used the same emulator project id, so the wipe hit dev data.

## Fix

Tests use their own emulator project `hieublog-test` (`GOOGLE_CLOUD_PROJECT` in `server/test-setup.ts`); dev stays on `hieublog-local`.

## How to avoid next time

Never set `GOOGLE_CLOUD_PROJECT=hieublog-local` in tests, and never point the `verify-blog` stack at `hieublog-test`. Each consumer of the shared emulator gets its own project id.
