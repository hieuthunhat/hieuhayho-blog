---
module: tooling
component: package.json overrides
problem_type: dependency-hoisting
tags: [typescript, react, npm-workspaces, types]
date: 2026-05-12
---

# `tsc` fails with TS2786 "cannot be used as a JSX component" after adding a React lib

## Symptom

`npm run build:client` / `npm run typecheck` fails with TS2786 on components from a newly added package (first seen with `react-markdown@10`).

## Root cause

The package peer-depends on `@types/react@19`. npm workspaces hoisted v19 to the root `node_modules`, and `tsc` resolved it instead of the client's `^18.3.0`.

## Fix

Root `package.json` `overrides` pins `@types/react` and `@types/react-dom` to `^18.3.0` (commit 32b98e9).

## How to avoid next time

After adding a React dependency, run `npm ls @types/react` — exactly one 18.x version should appear. Keep the override until the app moves to React 19.
