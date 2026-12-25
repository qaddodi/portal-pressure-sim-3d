#!/usr/bin/env node
// @ts-check

// The speed guard (22 Dec, his pick): a push may not download more, load slower or draw more than the commit it goes onto (docs/speed-guard.md).
// `node scripts/speed-guard.mjs [--base <ref>]`, run last by pre-push. Both trees are measured here, side by side, so no number is kept in a file.
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { affectedBy, buildGraph } from './import-graph.mjs';
import { bootBytes, readBudget } from './boot-bytes.mjs';
import { isFallback, listFiles, wireBytes } from './pwa.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

/** A cost is worse only past BOTH its share and its floor, so a tiny figure's wobble is never a finding. */
export const LIMITS = {
  bootKb: 30, totalKb: 150,
  passes: 0.05, draws: { share: 0.03, floor: 3 }, tris: { share: 0.03, floor: 5000 }, uploadKb: { share: 0.25, floor: 10 },
  loadMs: { share: 0.2, floor: 500 }, frameMs: { share: 0.25, floor: 0.5 },
};
/** The commit trailer that lets a named cost through: the owner accepted it. */
export const RAISE = /^Speed-Raise:\s*(\S.*)$/m;

/** @typedef {{ passes: number, draws: number, tris: number, uploadKb: number, ms: number }} View */
/** @typedef {{ patientMs: number, sceneMs: number, views: Record<string, View> }} Walked */

/** @typedef {{ bootKb: number, totalKb: number }} Sized */

const over = (/** @type {number} */ was, /** @type {number} */ is, /** @type {{ share: number, floor: number }} */ { share, floor }) => is - was > floor && is > was * (1 + share);
const fig = (/** @type {number} */ x, /** @type {string} */ unit) => `${x >= 100 ? Math.round(x).toLocaleString('en-US') : Math.round(x * 100) / 100}${unit}`;
const line = (/** @type {string} */ what, /** @type {number} */ was, /** @type {number} */ is, /** @type {string} */ unit) => `${what}: ${fig(was, unit)} before, ${fig(is,
  unit)} now (${is > was ? '+' : ''}${was ? Math.round((100 * (is - was)) / was) : 100}%)`;

/** What downloads more.  @param {Sized} was  @param {Sized} is  @param {number} budgetKb  @returns {string[]} */
export function judgeSize(was, is, budgetKb) {
  const out = [];
  if (is.bootKb - was.bootKb > LIMITS.bootKb) out.push(`${line('download before the app is usable', was.bootKb, is.bootKb, ' kB')}; a push may add ${LIMITS.bootKb} kB`);
  // (a base already over the budget is its own push's finding: only one that grows it further is stopped)
  else if (is.bootKb > budgetKb && is.bootKb - was.bootKb > 1) out.push(`${line('download before the app is usable', was.bootKb, is.bootKb, ' kB')}; over the ${budgetKb} kB budget (scripts/boot-budget.json)`);
  if (is.totalKb - was.totalKb > LIMITS.totalKb) out.push(`${line('download of the whole app', was.totalKb, is.totalKb, ' kB')}; a push may add ${LIMITS.totalKb} kB`);
  return out;
}

/** What each frame asks of the graphics chip: counts that repeat exactly, so one walk decides.  @param {Walked} was  @param {Walked} is  @returns {string[]} */
export function judgeCounts(was, is) {
  const out = [];
  for (const [view, a] of Object.entries(was.views)) {
    const b = is.views[view];
    if (!b) continue;
    if (b.passes - a.passes > LIMITS.passes) out.push(line(`${view}: drawing passes a frame`, a.passes, b.passes, ''));
    if (over(a.draws, b.draws, LIMITS.draws)) out.push(line(`${view}: draw calls a frame`, a.draws, b.draws, ''));
    if (over(a.tris, b.tris, LIMITS.tris)) out.push(line(`${view}: triangles a frame`, a.tris, b.tris, ''));
    if (over(a.uploadKb, b.uploadKb, LIMITS.uploadKb)) out.push(line(`${view}: data sent to the graphics chip a frame`, a.uploadKb, b.uploadKb, ' kB'));
  }
  return out;
}

/** What takes longer on this machine.  @param {Walked} was  @param {Walked} is  @returns {string[]} */
export function judgeTimes(was, is) {
  const out = [];
  if (over(was.sceneMs, is.sceneMs, LIMITS.loadMs)) out.push(line('loading: building the figure', was.sceneMs, is.sceneMs, ' ms'));
  if (over(was.patientMs, is.patientMs, LIMITS.loadMs)) out.push(line('loading: the model bringing a patient to rest', was.patientMs, is.patientMs, ' ms'));
  for (const [view, a] of Object.entries(was.views)) {
    const b = is.views[view];
    if (b && over(a.ms, b.ms, LIMITS.frameMs)) out.push(line(`${view}: processor time a frame`, a.ms, b.ms, ' ms'));
  }
  return out;
}

/** A time is a finding only when it is slower in both walks: the second loads the trees the other way round, so neither order nor a busy moment decides.
 * @param {string[]} once  @param {string[]} again */
export const inBoth = (once, again) => { const named = new Set(again.map((l) => l.split(':').slice(0, -1).join(':'))); return once.filter((l) => named.has(l.split(':').slice(0, -1).join(':'))); };

const SHIPPED = /^(src\/|public\/(?!guides\/|about\/)|index\.html$|vite\.config\.|package(-lock)?\.json$|scripts\/(pwa|hash-data|css-unused|glsl-comments|gz-best|organs-digest|bake-[\w-]+|speed-[\w-]+)\.)/;
const WALKED = ['src/scene/scene.ts', 'src/engine/hales/host/worker-core.js'];
const WALK_ITSELF = /^(package(-lock)?\.json|public\/anatomy\/|scripts\/(speed-|bake-skins|bake-organs))/;

/** What a change makes worth measuring. `reaches(files)` is every file that imports one of them, at any depth.
 * @param {string[]} changed  @param {(files: string[]) => Iterable<string>} reaches */
export function wanted(changed, reaches) {
  const size = changed.some((f) => SHIPPED.test(f));
  if (!size) return { size, walk: false };
  const up = new Set([...changed, ...reaches(changed)]);
  return { size, walk: changed.some((f) => WALK_ITSELF.test(f)) || WALKED.some((f) => up.has(f)) };
}

// ---- the two trees
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_(DIR|WORK_TREE|INDEX_FILE|PREFIX)$/.test(k)));
const git = (/** @type {string[]} */ ...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', env }).trim();

/** Runs node in `cwd`; rejects with the output's tail when it fails or outlives `limit` seconds. */
/** @returns {Promise<string>} */
function node(/** @type {string} */ cwd, /** @type {string[]} */ args, { limit = 300, extra = {} } = {}) {
  return new Promise((done, fail) => {
    let out = '';
    const c = spawn(process.execPath, args, { cwd, env: { ...env, ...extra } });
    const timer = setTimeout(() => c.kill('SIGKILL'), limit * 1000);
    c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
    c.once('close', (code) => { clearTimeout(timer); code === 0 ? done(out) : fail(new Error(`${args.join(' ')} failed in ${cwd}:\n${out.trim().split('\n').slice(-12).join('\n')}`)); });
  });
}

/** The figure's baked files: each bake is a no-op when what it is made from is unchanged. */
async function bake(/** @type {string} */ tree) { for (const b of ['bake-skins', 'bake-welds', 'bake-organs', 'bake-patients']) await node(tree, [`scripts/${b}.mjs`], { limit: 600 }); }

/** The base commit as a tree of its own, starting from this tree's baked files. */
function checkOut(/** @type {string} */ ref, /** @type {string} */ dir) {
  git('worktree', 'add', '--detach', '--force', dir, ref);
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'));
  // (force: false keeps the base's own committed files; only what is baked, and so missing, is copied)
  for (const f of ['public/anatomy', 'public/patients', 'public/lobule']) if (existsSync(join(root, f))) cpSync(join(root, f), join(dir, f), { recursive: true, force: false });
}

/** The deploy's cut of rules nothing uses (scripts/css-unused.mjs), in one process and in place: only the sizes are read here. */
const PRUNE = `import { readFileSync, writeFileSync } from 'node:fs';
import { builtStylesheets, corpus, namer, prune } from './scripts/css-unused.mjs';
const used = namer(corpus());
for (const f of builtStylesheets(process.argv[1])) writeFileSync(f, prune(readFileSync(f, 'utf8'), used).css);`;

/** The whole app: what the worker holds. It never fetches the launch pictures ahead (one a device). */
export const heldKb = (/** @type {string[]} */ files, /** @type {(f: string) => unknown} */ read) => Math.round(wireBytes(files.filter((f) => !isFallback(f)), read) / 1024);

/** The site as the deploy makes it (without the chart numbers), measured on the wire.  @returns {Promise<Sized>} */
async function size(/** @type {string} */ tree, /** @type {string} */ out) {
  const digest = (await node(tree, ['--input-type=module', '-e', "console.log((await import('./scripts/organs-digest.mjs')).organsDigest())"])).trim().split('\n').pop() ?? '';
  const sig = join(tree, 'public/patients/baked.json.sig');
  const extra = { VITE_BUILD: 'speed@guard', VITE_ORGANS_DIGEST: digest, VITE_PATIENTS: existsSync(sig) ? readFileSync(sig, 'utf8').trim() : '' };
  await node(tree, ['node_modules/vite/bin/vite.js', 'build', '--outDir', out, '--logLevel', 'error'], { extra });
  // (chart numbers lie in a tree only where one was baked or restored, never in the base: they would read as download the push added)
  rmSync(join(out, 'baked'), { recursive: true, force: true });
  await node(tree, ['--input-type=module', '-e', PRUNE, join(out, 'assets')]);
  await node(tree, ['scripts/hash-data.mjs', out]);
  await node(tree, ['scripts/pwa.mjs', out, 'speed']);
  const read = (/** @type {string} */ f) => readFileSync(join(out, f)), files = listFiles(out);
  return { bootKb: Math.round(bootBytes(files, read).total / 1024), totalKb: heldKb(files, read) };
}

/** Both trees walked in one process, turn about (scripts/speed-walk.ts is this tree's, so both are asked the same).  @returns {Promise<Walked[]>} the two, in the order given */
async function walk(/** @type {string} */ a, /** @type {string} */ b, /** @type {string} */ model) {
  const out = await node(root, [join(root, 'scripts/speed-walk.ts'), a, b, model], { limit: 240 });
  return JSON.parse(out.split('\n').find((l) => l.startsWith('SPEED '))?.slice(6) ?? 'null');
}

async function main() {
  const t0 = Date.now();
  const say = (/** @type {string} */ m) => console.log(`speed guard [${Math.round((Date.now() - t0) / 1000)} s]: ${m}`);
  const at = process.argv.indexOf('--base');
  const base = git('merge-base', at > 0 ? process.argv[at + 1] : 'origin/claude/project-thread-ge1swr', 'HEAD');
  const changed = [...new Set([...git('diff', '--name-only', base).split('\n'), ...git('ls-files', '-o', '--exclude-standard').split('\n')])].filter(Boolean);
  const files = git('ls-files', '-co', '--exclude-standard').split('\n').filter(Boolean);
  const graph = buildGraph(files, (/** @type {string} */ f) => { try { return readFileSync(join(root, f), 'utf8'); } catch { return ''; } });
  const need = wanted(changed, (c) => affectedBy(graph, c).keys());
  if (!need.size) return say('nothing shipped changed: nothing to measure');

  const tmp = mkdtempSync(join(tmpdir(), 'pps-speed-')), was = join(tmp, 'base');
  const problems = [], notes = [];
  try {
    // (a guard stopped part-way leaves its base tree registered)
    git('worktree', 'prune');
    checkOut(base, was);
    await bake(root);
    // (a base that cannot be baked, built or walked by today's scripts is said out loud, never read as "no change")
    const baseOk = await bake(was).then(() => true, (e) => { notes.push(`NOT COMPARED: the base ${base.slice(0, 9)} could not be baked. ${e.message}`); return false; });
    if (baseOk) {
      const [a, b] = await Promise.all([size(was, join(tmp, 'dist-base')).catch((e) => e), size(root, join(tmp, 'dist-head'))]);
      if (a instanceof Error) notes.push(`NOT COMPARED: download size, the base did not build. ${a.message}`);
      else {
        say(`${line('download before the app is usable', a.bootKb, b.bootKb, ' kB')}; ${line('whole app', a.totalKb, b.totalKb, ' kB')}`);
        problems.push(...judgeSize(a, b, readBudget().budgetKb));
      }
    }
    if (baseOk && need.walk) {
      const model = changed.some((f) => f.startsWith('src/engine/')) ? 'own' : 'same';
      // (today's walk may ask something the base does not have: the head walked against itself says whose fault a failure is)
      const pair = await walk(was, root, model).catch(async (e) => { await walk(root, root, 'same'); notes.push(`NOT COMPARED: loading and frames, the base could not be walked. ${e.message}`); return null; });
      if (pair) {
        const [a, b] = pair;
        say(`${line('building the figure', a.sceneMs, b.sceneMs, ' ms')}${model === 'own' ? `; ${line('patient to rest', a.patientMs, b.patientMs, ' ms')}` : ''}`);
        for (const [view, v] of Object.entries(b.views)) { const w = a.views[view]; if (w) say(`${view}: ${w.draws} to ${v.draws} draw calls, ${w.tris} to ${v.tris} triangles, ${fig(w.ms, '')} to ${fig(v.ms, ' ms')} a frame`); }
        let slower = judgeTimes(a, b);
        if (slower.length) {
          say(`something was slower (${slower.length}): walking again the other way round`);
          const [b2, a2] = await walk(root, was, model);
          slower = inBoth(slower, judgeTimes(a2, b2));
        }
        problems.push(...judgeCounts(a, b), ...slower);
      }
    } else if (!need.walk) say('the figure and the model are untouched: loading and frames not walked');
  } finally {
    try { git('worktree', 'remove', '--force', was); } catch { /* never checked out */ }
    rmSync(tmp, { recursive: true, force: true });
  }
  for (const n of notes) say(n);
  if (!problems.length) return say(notes.length ? 'PARTIAL: see NOT COMPARED above' : 'ok, nothing got worse');
  const raised = RAISE.exec(git('log', '--format=%B', `${base}..HEAD`));
  console.log(`\nspeed guard: the app got worse than ${base.slice(0, 9)}:\n  ${problems.join('\n  ')}`);
  if (raised) return say(`let through, Speed-Raise: ${raised[1]}`);
  console.log('Make it cheaper and push again. If the owner accepts the cost, add the commit trailer `Speed-Raise: <who decided, why>` (docs/speed-guard.md).');
  process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
