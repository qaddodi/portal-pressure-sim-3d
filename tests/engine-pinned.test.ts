import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// The copy of hales-engine (core, portal and the host) is never edited by hand: every file must match the hash scripts/sync-engine.mjs recorded.
const pinned = JSON.parse(readFileSync('src/engine/PINNED.json', 'utf8')) as { engine: { commit: string }; files: Record<string, string> };

test('the pin names the engine commit (the simulation host is the engine itself: hales/host)', () => {
  assert.match(pinned.engine.commit, /^[0-9a-f]{40}$/);
  assert.ok(!('host' in pinned), 'no host entry: the host is in hales-engine');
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

interface Ledger { engine: string; binding: string[]; everBound: string[]; nearAccepted: string[]; named: string[]; rows: Record<string, string>; directions: Record<string, string> }

test('at the pinned engine every binding study row is met, and none was unbound without a concession naming it', () => {
  const l = JSON.parse(readFileSync('src/engine/LEDGER.json', 'utf8')) as Ledger;
  assert.equal(l.engine, pinned.engine.commit, 'the ledger was read at another commit: run npm run repin');
  assert.ok(l.binding.length > 0, 'an empty ledger checks nothing');
  const met = (id: string) => l.rows[id] === 'ok' || (l.rows[id] === 'near' && l.nearAccepted.includes(id));
  assert.deepEqual(l.binding.filter((id) => !met(id)).map((id) => `${id}: ${l.rows[id]}`), [], 'fix the engine; never add a concession here');
  assert.deepEqual(l.everBound.filter((id) => !l.binding.includes(id) && !l.named.includes(id)), []);
  assert.deepEqual(Object.entries(l.directions).filter(([, v]) => v !== 'ok').map(([id, v]) => `${id}: ${v}`), []);
});

test('the sync fetches the engine first, refuses a file it cannot copy, and swaps the copy in whole (review M-13)', async () => {
  const { execFileSync } = await import('node:child_process');
  const { mkdtempSync, writeFileSync, mkdirSync, readdirSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join, resolve } = await import('node:path');
  const at = mkdtempSync(join(tmpdir(), 'sync-engine-')), env = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
  const git = (dir: string, ...a: string[]) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const commit = (dir: string, path: string, text: string) => { mkdirSync(join(dir, path, '..'), { recursive: true }); writeFileSync(join(dir, path), text); git(dir, 'add', '-A'); git(dir, '-c', 'commit.gpgsign=false', 'commit', '-qm', path); git(dir, 'push', '-q', 'origin', 'HEAD:main'); return git(dir, 'rev-parse', 'HEAD'); };
  const sync = (...more: string[]) => { try { execFileSync(process.execPath, [resolve('scripts/sync-engine.mjs'), '--engine', join(at, 'clone'), '--out', join(at, 'out'), ...more], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); return 0; } catch (e) { return (e as { status?: number }).status ?? -1; } };
  const pin = () => (JSON.parse(readFileSync(join(at, 'out', 'PINNED.json'), 'utf8')) as { engine: { commit: string } }).engine.commit;
  try {
    git(at, 'init', '-q', '--bare', '-b', 'main', 'origin.git');
    for (const c of ['clone', 'other']) { execFileSync('git', ['clone', '-q', join(at, 'origin.git'), join(at, c)], { env, stdio: 'ignore' }); git(join(at, c), 'checkout', '-q', '-b', 'main'); }
    const first = commit(join(at, 'clone'), 'src/core/a.js', 'export const a = 1;\n');
    assert.equal(sync(), 0); assert.equal(pin(), first);
    git(join(at, 'other'), 'pull', '-q', 'origin', 'main');
    const second = commit(join(at, 'other'), 'src/core/a.js', 'export const a = 2;\n');
    assert.equal(sync(), 0, 'the clone that never fetched pins the engine main as it is now');
    assert.equal(pin(), second);
    assert.equal(sync('--no-fetch'), 0, 'offline, a fetch under a day old is enough');
    commit(join(at, 'other'), 'src/core/table.json', '{}\n');
    assert.equal(sync(), 1, 'a file the sync does not copy (src/core/table.json) stops it');
    assert.equal(pin(), second, 'and the copy is left as it was');
    assert.deepEqual(readdirSync(join(at, 'out')).sort(), ['PINNED.json', 'hales'], 'no half-written folder is left beside it');
    git(join(at, 'other'), 'rm', '-q', 'src/core/table.json');
    const files = { directions: { cells: [{ id: 'd', binding: true }] }, observations: { rows: [{ id: 'a', binding: true }, { id: 'b' }] }, bound: { rows: ['a'] }, concessions: { concessions: [{ status: 'open', kind: 'near-accepted', where: { rows: ['a'] } }] },
      status: { observations: [{ id: 'a', status: 'near' }, { id: 'b', status: 'low' }], directions: [{ id: 'd', status: 'ok' }] } };
    for (const [name, body] of Object.entries(files)) commit(join(at, 'other'), `validation/${name}.json`, JSON.stringify(body));
    assert.equal(sync(), 0);
    const ledger = JSON.parse(readFileSync(join(at, 'out', 'LEDGER.json'), 'utf8')) as Ledger;
    assert.deepEqual([ledger.engine, ledger.binding, ledger.nearAccepted, ledger.rows], [pin(), ['a'], ['a'], { a: 'near', b: 'low' }]);
  } finally { rmSync(at, { recursive: true, force: true }); }
});
