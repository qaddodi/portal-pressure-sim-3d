#!/usr/bin/env node
// @ts-check
// Which talks a branch can have changed on the screen: `node scripts/changed-talks.mjs [base]`, and `npm run layout-check -- --changed` (docs/audit.md, The slide walk).
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
/** Files whose whole effect is in the finished deck. */
const DECK_DATA = [/^src\/decks\/(ag|nw)\/(?!index|types)[\w.-]+\.ts$/, /^src\/decks\/hp\/(data\/.*|cams\.ts)$/, /^src\/decks\/rw\/(kit\/.*|cams\.ts)$/, /^src\/decks\/(overlay|say)\//,
  /^src\/decks\/(overlay|split-slides|shared-slides|lvp-albumin|screen-cuts\.generated|slide-counts\.generated)\.ts$/, /^src\/ui\/strings\.generated\.ts$/];
/** Files a slide on the screen never reads (a package that moved shows in package-lock.json, so package.json alone is its scripts). */
const NOT_SEEN = [/^(tests|docs|scripts|tutorial|\.github|art|look)\//, /^[^/]+\.md$/, /^(package|tests-status|tsconfig[\w.]*)\.json$/, /^public\/guides\//, /^src\/ui\/debug\/(?!audit\/(app|run|scan|judge))/, /^src\/ui\/deck\/(first-pages|remote|take)\//,
  /^src\/ui\/deck\/notes[\w.-]*$/, /^src\/engine\/PINNED\.json$/];
/** The screens a deck is cut for (screen-cuts.ts, short-phone.ts). */
const SCREENS = ['402x874', '440x736', '820x1180', '1180x820', '1440x780', '1512x860'];

/** What a list of changed files means for the walk. Pure. @param {readonly string[]} files */
export function reachOf(files) {
  const seen = files.filter((f) => !NOT_SEEN.some((r) => r.test(f))), page = seen.filter((f) => !DECK_DATA.some((r) => r.test(f)));
  return page.length ? { reach: 'every', by: page } : seen.length ? { reach: 'decks', by: seen } : { reach: 'none', by: [] };
}

/** One checkout's finished decks at one screen, each as a hash. Runs in a process of its own: a deck asks the screen's size once. @param {string} root @param {string} screen */
async function deckHashes(root, screen) {
  const [w, h] = screen.split('x').map(Number);
  Object.assign(globalThis, { window: { innerWidth: w, innerHeight: h, matchMedia: () => ({ matches: false, addEventListener() {} }) }, location: { search: '', pathname: '/', hostname: 'localhost' } });
  const at = (/** @type {string} */ f) => import(pathToFileURL(join(root, f)).href);
  const { SOURCE_IDS, loadSource } = await at('src/decks/source.ts');
  /** @type {Record<string, string>} */ const out = {};
  for (const id of SOURCE_IDS) out[id] = createHash('sha256').update(JSON.stringify(await loadSource(id), (_, v) => (typeof v === 'function' ? String(v) : v))).digest('hex');
  return out;
}

/** The talks this checkout shows differently from `base`. `talks` null: every talk. @param {string} [base] @returns {{ talks: string[] | null, why: string }} */
export function changedTalks(base) {
  const git = (/** @type {string[]} */ ...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
  const from = base ?? git('merge-base', 'HEAD', 'origin/claude/project-thread-ge1swr');
  const lines = (/** @type {string} */ t) => t.split('\n').filter(Boolean);
  const files = [...new Set([...lines(git('diff', '--name-only', '--no-renames', from)), ...lines(git('ls-files', '--others', '--exclude-standard'))])];
  const { reach, by } = reachOf(files);
  if (reach === 'every') return { talks: null, why: `${by.slice(0, 3).join(', ')}${by.length > 3 ? ` and ${by.length - 3} more` : ''} can show on every slide` };
  if (reach === 'none') return { talks: [], why: `none of the ${files.length} changed file(s) shows on a slide` };
  const was = mkdtempSync(join(tmpdir(), 'talks-base-'));
  try {
    git('worktree', 'add', '--detach', '--quiet', was, from);
    if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(was, 'node_modules'));
    const read = (/** @type {string} */ root, /** @type {string} */ screen) => JSON.parse(execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--hashes', root, screen], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'inherit'] }));
    const moved = new Set();
    for (const s of SCREENS) { const a = read(was, s), b = read(ROOT, s); for (const id of Object.keys(b)) if (a[id] !== b[id]) moved.add(id); }
    return { talks: [...moved], why: `${by.length} deck file(s) changed` };
  } finally {
    try { git('worktree', 'remove', '--force', was); } catch { rmSync(was, { recursive: true, force: true }); git('worktree', 'prune'); }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  if (process.argv[2] === '--hashes') console.log(JSON.stringify(await deckHashes(process.argv[3] ?? ROOT, process.argv[4] ?? '402x874')));
  else { const { talks, why } = changedTalks(process.argv[2]); console.log(`${talks === null ? 'every talk' : talks.length ? talks.join(',') : 'no talk'}: ${why}`); }
}
