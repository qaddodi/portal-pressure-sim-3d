// A shared copy of the baked chart data, so a fresh container does not bake 40 decks (about 8 minutes on 4 cores) before the tests that read them can run.
// The files are named by the pinned engine (`charts-<engineKey>-<deck>.json`, `notes-<notesKey>-<deck>.json`) and each holds the signature of the words it was made from, so a file for other words is never read:
// restoring a wrong one costs nothing, the bake then redoes that deck alone (scripts/bake-charts.mjs). The cache is a folder anyone can write: `PPS_BAKE_CACHE=<dir>`, or `/mnt/project-files/bake-cache/` when it exists
// (the project's shared folder in a Claude thread). No cache, no change. Pure copy: it never judges a file.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const baked = fileURLToPath(new URL('../public/baked/', import.meta.url));
export const DEFAULT_CACHE = '/mnt/project-files/bake-cache/';

/** The cache folder to use, or null. */
export function cacheDir(env = process.env, exists = existsSync) {
  const dir = env.PPS_BAKE_CACHE || (exists('/mnt/project-files/') ? DEFAULT_CACHE : '');
  return dir ? (dir.endsWith('/') ? dir : `${dir}/`) : null;
}

/** The names a cache holds for these keys. */
export const wanted = (names, keys) => names.filter((n) => keys.some((k) => n.startsWith(k)) && n.endsWith('.json'));

async function keys() {
  const { engineKey } = await import('../src/ui/charts/baked/key.ts');
  const { notesKey } = await import('../src/ui/charts/baked/notes.ts');
  return [`charts-${engineKey()}-`, `notes-${notesKey()}-`];
}

/** Copies the cached files for this engine into public/baked/ where none is there yet. Returns how many it copied. */
export async function restore(dir = cacheDir()) {
  if (!dir || !existsSync(dir)) return 0;
  mkdirSync(baked, { recursive: true });
  let n = 0;
  for (const f of wanted(readdirSync(dir), await keys())) if (!existsSync(baked + f)) { copyFileSync(dir + f, baked + f); n++; }
  return n;
}

/** Writes public/baked/'s chart files for this engine into the cache (a file changes whole: written beside it, then renamed), and drops cached files of other engines. Returns how many it wrote. */
export async function save(dir = cacheDir()) {
  if (!dir) return 0;
  mkdirSync(dir, { recursive: true });
  const ks = await keys();
  let n = 0;
  for (const f of wanted(readdirSync(baked), ks)) {
    if (existsSync(dir + f) && readFileSync(dir + f).equals(readFileSync(baked + f))) continue;
    copyFileSync(baked + f, `${dir}${f}.part`); renameSync(`${dir}${f}.part`, dir + f); n++;
  }
  for (const f of readdirSync(dir)) if ((/^(charts|notes)-.*\.json$/.test(f)) && !ks.some((k) => f.startsWith(k))) rmSync(dir + f, { force: true });
  return n;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = cacheDir();
  if (!dir) { console.log('bake-cache: no cache folder (set PPS_BAKE_CACHE=<dir>)'); process.exit(0); }
  const what = process.argv[2];
  if (what === 'restore') console.log(`bake-cache: ${await restore(dir)} file(s) restored from ${dir}`);
  else if (what === 'save') console.log(`bake-cache: ${await save(dir)} file(s) saved to ${dir}`);
  else if (what === 'refresh') {
    // restore what is there, bake what is stale (every deck: minutes), save: run it once after the integration branch has moved a lot, or from the scheduled task, so the pre-push of every thread finds the chart data current
    console.log(`bake-cache: ${await restore(dir)} file(s) restored from ${dir}`);
    const { spawnSync } = await import('node:child_process');
    const r = spawnSync(process.execPath, [fileURLToPath(new URL('./bake-charts.mjs', import.meta.url))], { stdio: 'inherit' });
    console.log(`bake-cache: ${await save(dir)} file(s) saved to ${dir}`);
    process.exit(r.status ?? 1);
  } else { console.error('usage: node scripts/bake-cache.mjs restore|save|refresh'); process.exit(2); }
}
