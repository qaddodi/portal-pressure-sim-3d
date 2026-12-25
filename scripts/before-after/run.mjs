#!/usr/bin/env node
// `npm run before-after [-- --force]`: brings the before and after page up to the preview's newest build (docs/before-after.md), never from a push or a gate.
// Exit 0: ready to publish (<store>/publish.json). Exit 3: nothing new, or the preview is not ready. Exit 2: the run failed.
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import { FORMAT } from './capture.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SITE = 'https://qaddodi.github.io/portal-pressure-sim-3d';
const say = (m) => console.log(`[before-after ${new Date().toISOString().slice(11, 19)}] ${m}`);
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();

const run = (cmd, args, cwd = ROOT, env = {}) => /** @type {Promise<void>} */ (new Promise((ok, no) => {
  const p = spawn(cmd, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
  p.on('error', no);
  p.on('exit', (c) => (c === 0 ? ok() : no(new Error(`${cmd} ${args.slice(0, 3).join(' ')} ended with ${c}`))));
}));

/** A deployed site's own word for what it is: its commit and how many chart files are still to come. */
export function readBuildInfo(text) {
  const commit = /^commit (\w+)/m.exec(text)?.[1];
  const left = Number(/^charts_left (\d+)/m.exec(text)?.[1] ?? 0);
  if (!commit) throw new Error('build-info.txt names no commit');
  return { commit, left };
}
const buildInfo = async (path) => readBuildInfo(await (await fetch(`${SITE}${path}/build-info.txt?t=${new Date().getTime()}`)).text());

/** A checkout of one commit beside this one, its packages installed: the slide list, and for main the server, must be that build's own. */
async function tree(dir, commit) {
  if (!existsSync(dir)) git('worktree', 'add', '--force', '--detach', dir, commit);
  else execFileSync('git', ['checkout', '--force', '--detach', commit], { cwd: dir, stdio: 'ignore' });
  if (!existsSync(join(dir, 'node_modules'))) await run('npm', ['ci', '--ignore-scripts'], dir);
  return dir;
}

async function main() {
  const argv = process.argv.slice(2);
  const opt = (name, or) => { const i = argv.indexOf(name); return i < 0 ? or : argv[i + 1]; };
  const store = resolve(opt('--store', existsSync('/mnt/project-files') ? '/mnt/project-files/before-after' : join(ROOT, 'look/before-after')));
  const scratch = resolve(opt('--scratch', '/tmp/before-after'));
  mkdirSync(store, { recursive: true });
  const read = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null);

  const preview = await buildInfo('/preview'), live = await buildInfo('');
  const last = read(join(store, 'last/shots.json')), mainShots = read(join(store, 'main/shots.json'));
  const mainMoved = !mainShots || !mainShots.sha.startsWith(live.commit) || mainShots.format !== FORMAT;
  if (!argv.includes('--force') && last?.sha.startsWith(preview.commit) && !mainMoved) { say(`nothing new: the page already shows ${preview.commit}`); return 3; }
  if (preview.left) { say(`not ready: the preview's charts are still being baked (${preview.left} left)`); return 3; }

  git('fetch', '-q', 'origin', 'claude/project-thread-ge1swr', 'main');
  const capture = join(ROOT, 'scripts/before-after/capture.mjs'), page = join(ROOT, 'scripts/before-after/page.py');
  const newTree = await tree(join(scratch, 'tree-preview'), preview.commit);
  const newShots = join(scratch, `new-${preview.commit}-f${FORMAT}`);
  const mainArgs = [];
  // (the preview and main are taken side by side: each is a browser of its own, and a first run is an hour one after the other)
  const takeMain = async () => {
    if (!mainMoved) return;
    const mainTree = await tree(join(scratch, 'tree-main'), live.commit);
    await run('node', ['scripts/ensure-baked.mjs'], mainTree);
    const mainOut = join(scratch, `main-${live.commit}-f${FORMAT}`);
    await run('node', [capture, '--serve', '--root', mainTree, '--out', mainOut]);
    mainArgs.push('--main', mainOut, '--main-sha', live.commit, '--format', String(FORMAT));
  };
  await Promise.all([takeMain(), run('node', [capture, '--base', `${SITE}/preview/`, '--root', newTree, '--out', newShots])]);
  const after = await buildInfo('/preview');
  if (after.commit !== preview.commit) say(`the preview moved to ${after.commit} during the run: the next run takes it`);

  const subjects = join(scratch, 'subjects.txt');
  writeFileSync(subjects, last ? git('log', '--no-merges', '--format=%s', `${last.sha}..${preview.commit}`) : '');
  const pageArgs = [page, '--store', store, '--new', newShots, '--sha', preview.commit, '--subjects', subjects, ...mainArgs];
  await run('python3', pageArgs);
  const only = readFileSync(join(store, 'confirm.txt'), 'utf8').trim();
  const again = join(scratch, `again-${preview.commit}`);
  rmSync(again, { recursive: true, force: true });
  mkdirSync(again, { recursive: true });
  if (only) await run('node', [capture, '--base', `${SITE}/preview/`, '--root', newTree, '--out', again, '--only', only]);
  await run('python3', [...pageArgs, '--confirm', again]);
  say(`ready to publish: ${join(store, 'site')} (files in ${join(store, 'publish.json')})`);
  return 0;
}

main().then((c) => process.exit(c), (e) => { console.error(e); process.exit(2); });
