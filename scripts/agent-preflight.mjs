#!/usr/bin/env node
/**
 * Readiness check for an agent starting work in this worktree.
 *
 *   npm run agent:preflight -- --mode review|tests|repair [--json]
 *
 * review  source inspection only (git state)
 * tests   + dependencies installed, emulator reachable for server tests
 * repair  + server/.env present, hooks installed
 *
 * Prints each check with a reason and the next action. Exit 1 if any blocker.
 * Readiness is not a test result.
 */
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const mode = args[args.indexOf('--mode') + 1] ?? 'review';
const asJson = args.includes('--json');
if (!['review', 'tests', 'repair'].includes(mode)) {
  console.error('usage: agent-preflight --mode review|tests|repair [--json]');
  process.exit(2);
}

const git = (...a) => {
  try {
    return execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
};

const checks = [];
const add = (name, ok, reason, next, blocking = true) => checks.push({ name, ok, blocking, reason, next });
const level = { review: 0, tests: 1, repair: 2 }[mode];

// --- review ---
const branch = git('branch', '--show-current') || '(detached)';
const dirty = git('status', '--porcelain').split('\n').filter(Boolean).length;
add('git', true, `branch ${branch}, ${dirty} changed path(s)`, dirty ? 'Preserve unrelated changes; other sessions may own them.' : '-', false);
const behind = git('rev-list', '--count', 'HEAD..master');
if (behind && behind !== '0' && branch !== 'master') {
  add('base', true, `HEAD is ${behind} commit(s) behind local master`, 'Re-read AGENTS.md on master if rules may have changed.', false);
}

// --- tests ---
if (level >= 1) {
  const [major] = process.versions.node.split('.').map(Number);
  add('node', major >= 20, `node ${process.versions.node}`, major >= 20 ? '-' : 'Use Node 20+.');
  const deps = ['node_modules', 'client/node_modules', 'server/node_modules'].every((p) => existsSync(p)) || existsSync('node_modules/.package-lock.json');
  add('deps', deps, deps ? 'node_modules present' : 'node_modules missing', deps ? '-' : 'npm ci');
  const emu = process.env.FIRESTORE_EMULATOR_HOST ?? 'localhost:8080';
  let emuOk = false;
  try {
    const res = await fetch(`http://${emu}`, { signal: AbortSignal.timeout(1500) });
    emuOk = res.ok;
  } catch {}
  add('emulator', emuOk, `Firestore emulator ${emu} ${emuOk ? 'reachable' : 'unreachable'}`, emuOk ? '-' : 'npm run dev:emu (server tests need it; client tests do not)', false);
}

// --- repair ---
if (level >= 2) {
  const env = existsSync('server/.env');
  add('server-env', env, env ? 'server/.env present' : 'server/.env missing', env ? '-' : 'cp server/.env.example server/.env and fill it in');
  const hooks = git('config', '--get', 'core.hooksPath');
  add('hooks', hooks === '.husky', `core.hooksPath=${hooks || '(unset)'}`, hooks === '.husky' ? '-' : 'npm run prepare', false);
}

const blockers = checks.filter((c) => c.blocking && !c.ok);
if (asJson) {
  console.log(JSON.stringify({ mode, ready: blockers.length === 0, checks }, null, 2));
} else {
  console.log(`agent preflight (${mode})`);
  for (const c of checks) {
    const tag = c.ok ? 'ok  ' : c.blocking ? 'BLOCK' : 'warn';
    console.log(`  ${tag} ${c.name.padEnd(10)} ${c.reason}${c.next !== '-' ? `\n        next: ${c.next}` : ''}`);
  }
  console.log(blockers.length ? `NOT READY: ${blockers.length} blocker(s)` : 'READY');
}
process.exit(blockers.length ? 1 : 0);
