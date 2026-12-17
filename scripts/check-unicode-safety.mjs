#!/usr/bin/env node
/**
 * Detect suspicious invisible Unicode in source files (Trojan Source bidi
 * controls, zero-width chars, Unicode tags, variation-selector / private-use
 * payload hiding). Ported from worldmonitor, trimmed for this repo.
 *
 *   node scripts/check-unicode-safety.mjs            # scan client/src, server/src, api, scripts, .husky
 *   node scripts/check-unicode-safety.mjs --staged   # scan files staged for commit
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const STAGED = process.argv.includes('--staged');
const SCAN_ROOTS = ['client/src', 'server/src', 'server/test-setup.ts', 'api', 'scripts', '.husky', '.agents'];
const EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.yml', '.yaml', '.sh', '.md', '']);
const SKIP = ['node_modules/', 'dist/', '.git/', 'emulator-data/'];

const RULES = [
  [/[\u202A-\u202E\u2066-\u2069\u200E\u200F\u061C]/u, 'bidi control'],
  [/[\u200B\u200C\u200D\u2060\u2061-\u2064\uFEFF\u00AD\u180E]/u, 'zero-width / invisible'],
  [/[\u{E0000}-\u{E007F}]/u, 'Unicode tag'],
  [/[\uFE00-\uFE0F\u{E0100}-\u{E01EF}]/u, 'variation selector'],
  [/[\uE000-\uF8FF\u{F0000}-\u{FFFFD}\u{100000}-\u{10FFFD}]/u, 'private use'],
];
// Emoji sequences legitimately use ZWJ (U+200D) and VS16 (U+FE0F) in copy.
const EMOJI_JOIN = /\p{Extended_Pictographic}[\uFE0F\u200D]|[\u200D]\p{Extended_Pictographic}/gu;

const scannable = (p) => !SKIP.some((s) => p.includes(s)) && EXTS.has(extname(p));

function walk(p, out) {
  if (!existsSync(p)) return;
  const st = statSync(p);
  if (st.isDirectory()) {
    for (const e of readdirSync(p)) walk(join(p, e), out);
  } else if (st.isFile()) {
    const rel = relative(ROOT, p);
    if (scannable(rel)) out.push(rel);
  }
}

function files() {
  if (STAGED) {
    const raw = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'], { encoding: 'utf8' });
    return raw.split('\0').filter(Boolean).filter(scannable);
  }
  const out = [];
  for (const r of SCAN_ROOTS) walk(join(ROOT, r), out);
  return out;
}

let findings = 0;
for (const file of files()) {
  let text;
  try {
    text = readFileSync(join(ROOT, file), 'utf8');
  } catch {
    continue;
  }
  text.split('\n').forEach((line, i) => {
    const cleaned = line.replace(EMOJI_JOIN, '');
    for (const [re, label] of RULES) {
      const m = cleaned.match(re);
      if (m) {
        const cp = m[0].codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
        console.error(`${file}:${i + 1}: ${label} U+${cp}`);
        findings++;
      }
    }
  });
}

if (findings) {
  console.error(`\n${findings} suspicious Unicode character(s). Remove them, or exclude the file in scripts/check-unicode-safety.mjs if intentional.`);
  process.exit(1);
}
console.log('Unicode safety check passed.');
