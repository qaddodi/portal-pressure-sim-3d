import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// The copy of hales-engine (core, portal and the host) is never edited by hand: every file must match the hash scripts/sync-engine.mjs recorded.
const pinned = JSON.parse(readFileSync('src/engine/PINNED.json', 'utf8')) as { engine: { commit: string }; files: Record<string, string> };

test('the pin names the engine commit (the simulation host is the engine itself: hales/host)', () => {
  assert.match(pinned.engine.commit, /^[0-9a-f]{40}$/);
  assert.ok(!('host' in pinned), 'no entry for the 2D app: the host is in hales-engine');
  assert.ok('hales/host/worker-core.js' in pinned.files && 'hales/host/protocol.d.ts' in pinned.files);
});

test('every vendored file matches its recorded hash', () => {
  const changed: string[] = [];
  for (const [path, hash] of Object.entries(pinned.files)) {
    const text = readFileSync(`src/engine/${path}`, 'utf8');
    if (createHash('sha256').update(text).digest('hex') !== hash) changed.push(path);
  }
  assert.deepEqual(changed, [], 'edit hales-engine and run npm run sync:engine, not the copy');
});

test('the sync fetches the engine first, refuses a file it cannot copy, and swaps the copy in whole (review M-13)', async () => {
  const { execFileSync } = await import('node:child_process');
  const { mkdtempSync, writeFileSync, mkdirSync, readdirSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join, resolve } = await import('node:path');
  const at = mkdtempSync(join(tmpdir(), 'sync-engine-')), env = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
  const git = (dir: string, ...a: string[]) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const commit = (dir: string, path: string, text: string) => { mkdirSync(join(dir, path, '..'), { recursive: true }); writeFileSync(join(dir, path), text); git(dir, 'add', '-A'); git(dir, '-c', 'commit.gpgsign=false', 'commit', '-qm', path); git(dir, 'push', '-q', 'origin', 'HEAD:main'); return git(dir, 'rev-parse', 'HEAD'); };
  const sync = (...more: string[]) => { try { execFileSync(process.execPath, [resolve('scripts/sync-engine.mjs'), '--engine', join(at, 'clone'), '--out', join(at, 'out'), ...more], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); return ''; } catch (e) { return String((e as { stderr?: string }).stderr); } };
  const pin = () => (JSON.parse(readFileSync(join(at, 'out', 'PINNED.json'), 'utf8')) as { engine: { commit: string } }).engine.commit;
  try {
    git(at, 'init', '-q', '--bare', '-b', 'main', 'origin.git');
    for (const c of ['clone', 'other']) { execFileSync('git', ['clone', '-q', join(at, 'origin.git'), join(at, c)], { env, stdio: 'ignore' }); git(join(at, c), 'checkout', '-q', '-b', 'main'); }
    const first = commit(join(at, 'clone'), 'src/core/a.js', 'export const a = 1;\n');
    assert.equal(sync(), ''); assert.equal(pin(), first);
    git(join(at, 'other'), 'pull', '-q', 'origin', 'main');
    const second = commit(join(at, 'other'), 'src/core/a.js', 'export const a = 2;\n');
    assert.equal(sync(), '', 'the clone that never fetched pins the engine main as it is now');
    assert.equal(pin(), second);
    assert.equal(sync('--no-fetch'), '', 'offline, a fetch under a day old is enough');
    commit(join(at, 'other'), 'src/core/table.json', '{}\n');
    assert.match(sync(), /not \.js or \.d\.ts.*src\/core\/table\.json/, 'a file the sync does not copy stops it');
    assert.equal(pin(), second, 'and the copy is left as it was');
    assert.deepEqual(readdirSync(join(at, 'out')).sort(), ['PINNED.json', 'hales'], 'no half-written folder is left beside it');
  } finally { rmSync(at, { recursive: true, force: true }); }
});
