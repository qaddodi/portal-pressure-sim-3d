#!/usr/bin/env node
// @ts-check

// The released site at / is replaced only by a newer release that built (pages.yml): `seal` lists a build's files,
// `keep` copies the published release back from its public address when main's build is refused.
import { createHash } from 'node:crypto';
import { appendFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

export const MANIFEST = 'live-files.json';
const sha = (/** @type {Uint8Array} */ bytes) => createHash('sha256').update(bytes).digest('hex');

/** Writes `dir`/live-files.json: every file of the build (no dot files: the host does not serve them) with its hash.
 *  @param {string} dir @param {string} commit */
export function seal(dir, commit) {
  /** @type {Record<string, string>} */
  const files = {};
  const walk = (/** @type {string} */ d) => {
    for (const n of readdirSync(d)) {
      if (n.startsWith('.')) continue;
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p); else files[relative(dir, p).split('\\').join('/')] = sha(readFileSync(p));
    }
  };
  walk(dir);
  delete files[MANIFEST];
  writeFileSync(join(dir, MANIFEST), JSON.stringify({ commit, files }));
  return files;
}

const safe = (/** @type {string} */ f) => !f.startsWith('/') && !f.split('/').some((/** @type {string} */ p) => p === '..' || p === '');

/** Copies the release into `out` (a new folder, made only when whole): 'recovered', 'none' (none published), or 'stuck' (publish nothing over it).
 *  @param {string} site @param {string} out @param {{ fetch?: typeof fetch, tries?: number, lanes?: number, wait?: (ms: number) => Promise<unknown>, stamp?: string }} [o] */
export async function keep(site, out, { fetch: get = fetch, tries = 4, lanes = 8, wait = (ms) => new Promise((r) => setTimeout(r, ms)), stamp = '0' } = {}) {
  const base = site.endsWith('/') ? site : `${site}/`;
  // (a query of its own gets past the host's ten-minute copies)
  const ask = async (/** @type {string} */ f, /** @type {((b: Buffer) => boolean) | undefined} */ ok = undefined) => {
    let status = 0;
    for (let i = 0; i < tries; i++) {
      if (i) await wait(1000 * 2 ** i);
      try {
        const r = await get(`${base}${f.split('/').map(encodeURIComponent).join('/')}?keep=${stamp}-${i}`, { signal: AbortSignal.timeout(60000) });
        status = r.status;
        if (status === 404) continue;
        if (status !== 200) continue;
        const bytes = Buffer.from(await r.arrayBuffer());
        if (!ok || ok(bytes)) return { status, bytes };
        status = -1;
      } catch { status = 0; }
    }
    return { status, bytes: null };
  };
  const list = await ask(MANIFEST);
  let manifest = null;
  try { manifest = list.bytes ? JSON.parse(list.bytes.toString('utf8')) : null; } catch { manifest = null; }
  if (!manifest?.files || !Object.keys(manifest.files).every(safe)) {
    const info = await ask('build-info.txt');
    const released = info.bytes ? /^branch main$/m.test(info.bytes.toString('utf8')) : info.status !== 404;
    return { state: released || list.status !== 404 ? 'stuck' : 'none' };
  }
  const names = Object.keys(manifest.files);
  mkdirSync(dirname(out), { recursive: true });
  const part = mkdtempSync(`${out}.part-`);
  let next = 0, missing = '';
  const lane = async () => {
    while (next < names.length && !missing) {
      const f = names[next++], got = await ask(f, (/** @type {Buffer} */ b) => sha(b) === manifest.files[f]);
      if (!got.bytes) { missing = `${f} (${got.status === -1 ? 'other bytes' : `status ${got.status}`})`; return; }
      mkdirSync(dirname(join(part, f)), { recursive: true });
      writeFileSync(join(part, f), got.bytes);
    }
  };
  await Promise.all(Array.from({ length: lanes }, lane));
  if (missing) return { state: 'stuck', why: missing };
  writeFileSync(join(part, MANIFEST), /** @type {Buffer} */ (list.bytes));
  renameSync(part, out);
  return { state: 'recovered', commit: manifest.commit, files: names.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, a, b] = process.argv.slice(2);
  if (cmd === 'seal' && a && b) console.log(`live-site: listed ${Object.keys(seal(a, b)).length} files of ${b}`);
  else if (cmd === 'keep' && a && b) {
    const r = await keep(a, b, { stamp: process.env.GITHUB_RUN_ID ?? String(process.pid) });
    console.log(`live-site: ${r.state}${r.commit ? ` ${r.commit} (${r.files} files)` : ''}${r.why ? `: ${r.why}` : ''}`);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `state=${r.state}\ncommit=${r.commit ?? ''}\n`);
  } else { console.error('usage: live-site.mjs seal <dist> <commit> | keep <site-url> <out-dir>'); process.exit(2); }
}
