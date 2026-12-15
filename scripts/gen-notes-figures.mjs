// Bakes Print notes' figures once for every reader (owner, 15 Dec 2026: "render them and save them and reuse and only change them if we actually change the slide views"; "build them in a
// size that we can use even if they're big"). Each talk's figures are drawn by the app's own walk (scripts/notes-proof/capture.mjs: `?notes=<id>&draw` in headless Chromium with SwiftShader)
// at twice the Mac's pixels as WebP, and kept in public/notes-figures/ under their key (src/ui/deck/figures/baked.ts figureKey): `f/<key>.webp` the picture, `f/<key>.svg` the figure with
// the picture's address left as PIC, `index.json` each talk's keys. A talk whose figures are all kept under their current keys is skipped, so a run after a slide view changed draws only the
// talks whose figures moved. A HEADLESS RUN: it needs the owner's OK every time (AGENTS.md).
//
//   node scripts/gen-notes-figures.mjs [all | talk,talk] [--jobs 3] [--force] [--prune]
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(root, 'public/notes-figures'), FILES = resolve(OUT, 'f'), INDEX = resolve(OUT, 'index.json');
/** The bake's size: twice the Mac's pixels, print-sharp at the widest a figure is laid on the page (a full-width figure at the PDF's 3 pixels to a CSS px), and its file type. */
export const BAKE_RATIO = 2, BAKE_PIC = 'webp';

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const opt = (f, d) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : d; };
const jobs = Math.max(1, Number(opt('--jobs', 3)));
const which = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--jobs') ?? 'all';

const { deckOrder } = await import('../src/decks/registry.ts');
const { loadDeck } = await import('../src/ui/deck/deck-of.ts');
const { figureAsks } = await import('../src/ui/deck/figures/blocks.ts');
const { figureKey, hash64, PIC, FIGURE_EPOCH } = await import('../src/ui/deck/figures/baked.ts');
const pinned = JSON.parse(readFileSync(resolve(root, 'src/engine/PINNED.json'), 'utf8'));
const { startServer } = await import('./notes-proof/server.mjs');
const { captureTalk } = await import('./notes-proof/capture.mjs');

const readIndex = () => (existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, 'utf8')) : { epoch: FIGURE_EPOCH, engine: pinned.engine.commit, talks: {} });
const index = readIndex();
const writeIndex = () => {
  index.epoch = FIGURE_EPOCH; index.engine = pinned.engine.commit;
  index.talks = Object.fromEntries(Object.keys(index.talks).sort().map((k) => [k, index.talks[k]]));
  writeFileSync(INDEX, `${JSON.stringify(index, null, 1)}\n`);
};
mkdirSync(FILES, { recursive: true });

/** The keys a talk's figures have now, by block. */
async function keysOf(id) {
  const d = await loadDeck(id);
  if (!d) throw new Error(`no talk ${id}`);
  return Object.fromEntries(figureAsks(d).map((a) => [a.block, figureKey(d, a)]));
}
const kept = (k) => existsSync(resolve(FILES, `${k}.svg`)) && existsSync(resolve(FILES, `${k}.webp`));
/** The key of an instrument's picture: the talk, the instrument and every figure's key it was drawn beside. */
const extraKey = (id, ik, keys) => hash64(JSON.stringify([id, ik, Object.values(keys)]));

/** One figure's SVG split into its picture (written as `<key>.webp`) and the rest (`<key>.svg`). False when the picture is not a WebP (it is then not kept: Print notes draws it live). */
function keep(key, svg) {
  const m = /data:image\/webp;base64,([A-Za-z0-9+/=]+)/.exec(svg);
  if (!m) return false;
  writeFileSync(resolve(FILES, `${key}.webp`), Buffer.from(m[1], 'base64'));
  writeFileSync(resolve(FILES, `${key}.svg`), svg.replace(m[0], PIC));
  return true;
}

const talks = which === 'all' ? deckOrder() : which.split(',');
const todo = [];
for (const id of talks) {
  const keys = await keysOf(id);
  const have = index.talks[id];
  const fresh = have && Object.entries(keys).every(([b, k]) => have.figures[b] === k && kept(k)) && Object.keys(have.figures).length === Object.keys(keys).length;
  if (!Object.keys(keys).length) { index.talks[id] = { figures: {} }; continue; }
  if (fresh && !flag('--force')) { console.log(`${id}: all ${Object.keys(keys).length} figures kept under their keys`); continue; }
  todo.push({ id, keys });
}
writeIndex();
console.log(`to bake: ${todo.length} talks, ${todo.reduce((n, t) => n + Object.keys(t.keys).length, 0)} figures, ${jobs} at a time`);

const srv = await startServer({ port: 5297, figureMs: 240000 });
const t0 = Date.now(), report = [];
try {
  let next = 0;
  const worker = async () => {
    while (next < todo.length) {
      const { id, keys } = todo[next++];
      const s = Date.now();
      try {
        const c = await captureTalk({ base: srv.base, id, tries: 2, ratio: BAKE_RATIO, pic: BAKE_PIC, say: (m) => console.log(`  ${id}: ${m}`) });
        const figures = {}, extras = {};
        for (const [b, svg] of Object.entries(c.shots)) if (keys[b] && keep(keys[b], svg)) figures[b] = keys[b];
        if (Object.keys(figures).length === Object.keys(keys).length) {
          for (const [ik, svg] of Object.entries(c.extras ?? {})) { const k = extraKey(id, ik, keys); if (keep(k, svg)) extras[ik] = k; }
        }
        index.talks[id] = { figures, ...(Object.keys(extras).length ? { extras } : {}) };
        writeIndex();
        const line = `${id}: ${Object.keys(figures).length} of ${Object.keys(keys).length} figures kept, ${Object.keys(extras).length} instrument pictures, ${Math.round((Date.now() - s) / 1000)} s`;
        report.push(line); console.log(line);
      } catch (e) { const line = `${id}: FAILED ${String(e?.message ?? e).slice(0, 200)}`; report.push(line); console.log(line); }
    }
  };
  await Promise.all(Array.from({ length: Math.min(jobs, todo.length) }, worker));
} finally { await srv.close(); }

if (flag('--prune')) {
  const used = new Set(Object.values(index.talks).flatMap((t) => [...Object.values(t.figures), ...Object.values(t.extras ?? {})]));
  let gone = 0;
  for (const f of readdirSync(FILES)) if (!used.has(f.replace(/\.(svg|webp)$/, ''))) { rmSync(resolve(FILES, f)); gone++; }
  console.log(`pruned ${gone} files no talk uses`);
}
console.log(`done in ${Math.round((Date.now() - t0) / 60000)} min\n${report.join('\n')}`);
