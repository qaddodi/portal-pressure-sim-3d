#!/usr/bin/env node
// The proof of the printed Lecture notes, in one command: every printed page of the talks asked for, on Letter and on an iPhone, judged against the owner's rules (13 and 14 Dec 2026;
// scripts/notes-proof/checks.ts), with one report.
//   node scripts/notes-proof.mjs <talk ids...|all> [--custom] [--out <dir>/] [--port 5213] [--figure-s <s>] [--tries 3] [--figures <dir>/] [--devices letter] [--ink 12]
// (a) The figures are drawn by the app itself: `?notes=<id>` in headless Chromium with SwiftShader against a vite dev server of this repo (notes-proof/capture.mjs); a figure that comes back
//     as a miss is drawn again, and one still missing is named in the report. `--figure-s` sets the walk's time limit for one figure in the served code only (a busy machine), and says so.
//     `--figures <dir>/` reuses captures saved as <dir>/<id>.json ({block: svg}) instead.
// (b) The notes are laid out from those figures by the app's own code (handout.ts openHandout, notes-pages.ts) on each device (notes-proof/render.mjs).
// (c) Every sheet is judged: words near a figure's ink or names, blanks of three lines or more, figures that bleed or print black, names on strokes, initials beside empty space.
// `--custom` adds a talk of your own (notes-proof/custom-deck.json: a figure slide, a figure with its chart, a chart of flows), put in the device's library as the app keeps one.
// Writes <out>report.md, <out>report.json, <out>figures/<id>.json, <out>pages/<talk>-<device>-NN.jpg (and -marked.jpg where a sheet has faults). Needs a browser: the owner's OK.
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { REPO, startServer } from './notes-proof/server.mjs';
import { captureTalk } from './notes-proof/capture.mjs';
import { DEVICES, renderTalk } from './notes-proof/render.mjs';
import { writeReport } from './notes-proof/report.mjs';

const argv = process.argv.slice(2);
const opt = (name, d) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : d; };
const flag = (name) => argv.includes(`--${name}`);
const VALUED = new Set(['--out', '--port', '--figure-s', '--tries', '--figures', '--devices', '--ink']);
const ids = argv.filter((a, i) => !a.startsWith('--') && !VALUED.has(argv[i - 1]));
if (!ids.length && !flag('custom')) {
  console.error('usage: node scripts/notes-proof.mjs <talk ids...|all> [--custom] [--out <dir>/] [--port 5213] [--figure-s <s>] [--tries 3] [--figures <dir>/] [--devices letter]');
  process.exit(2);
}
const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
const slash = (d) => (d.endsWith('/') ? d : `${d}/`);
const OUT = slash(opt('out', `/mnt/project-files/notes-magazine-13dec/proof/run-${stamp}/`));
const figureS = Number(opt('figure-s', 0)), tries = Number(opt('tries', 3)), ink = Number(opt('ink', 12)), port = Number(opt('port', 5213));
const devices = opt('devices', Object.keys(DEVICES).join(',')).split(',').filter((d) => DEVICES[d]);
const reuse = opt('figures', '') ? slash(opt('figures', '')) : '';
mkdirSync(`${OUT}figures`, { recursive: true });
/** @typedef {{ reused?: string, asked?: number, error?: string, drawn: number, misses: unknown[], tries: unknown[] }} Capture */
/** @typedef {{ id: string, custom: boolean, capture: Capture | null, devices: object }} Talk */

/** @typedef {{ commit: string, started: string, command: string, figureS: number, raised: boolean, devices: string[], ink: number, talks: Record<string, Talk>, ended?: string }} Run */
const t0 = Date.now(), say = (m) => console.log(`[${String(Math.round((Date.now() - t0) / 1000)).padStart(5)} s] ${m}`);

// (the baked chart data from the shared cache, as the gate restores it: without it a chart is worked out live and prints its waiting words)
try { const { restore } = await import('./bake-cache.mjs'); say(`bake cache: ${await restore()} file(s) restored`);
  } catch (e) { say(`bake cache: not restored (${/** @type {Error} */ (e)?.message ?? e})`); }

const srv = await startServer({ port, figureMs: figureS * 1000 });
say(`dev server ${srv.base}${figureS ? ` (one figure may take ${figureS} s, raised from the app's 45 s for this proof only)` : ''}`);
let talks = ids;
if (ids.includes('all')) talks = (await srv.server.ssrLoadModule(`${REPO}/src/decks/registry.ts`)).deckOrder();
const custom = flag('custom') ? JSON.parse(readFileSync(new URL('./notes-proof/custom-deck.json', import.meta.url), 'utf8')) : null;
const mine = custom ? [custom] : [];
if (custom) talks = [...talks, custom.id];

const commit = (() => { try { return execSync('git rev-parse --short HEAD', { cwd: REPO }).toString().trim(); } catch { return 'unknown'; } })();
/** @type {Run} */
const run = { commit, started: new Date().toISOString(), command: `node scripts/notes-proof.mjs ${argv.join(' ')}`, figureS: figureS || 45, raised: !!figureS, devices, ink, talks: {} };
const save = () => { writeFileSync(`${OUT}report.json`, JSON.stringify(run, null, 1)); writeReport(run, OUT); };
try {
  for (const id of talks) {
    /** @type {Talk} */
    const t = { id, custom: id === custom?.id, capture: null, devices: {} };
    run.talks[id] = t;
    let figs;
    const kept = reuse && existsSync(`${reuse}${id}.json`) ? `${reuse}${id}.json` : '';
    if (kept) {
      figs = JSON.parse(readFileSync(kept, 'utf8'));
      t.capture = { reused: kept, drawn: Object.keys(figs).length, misses: [], tries: [] };
      say(`${id}: ${t.capture.drawn} figures reused from ${kept}`);
    } else {
      say(`${id}: drawing the figures`);
      try {
        const c = await captureTalk({ base: srv.base, id, mine, tries, say: (m) => say(`${id}: ${m}`) });
        figs = c.shots;
        t.capture = { asked: c.blocks.length, drawn: Object.keys(c.shots).length, misses: c.misses, tries: c.tries };
      } catch (e) {
        figs = {};
        t.capture = { error: String(/** @type {Error} */ (e)?.message ?? e).slice(0, 400), drawn: 0, misses: [], tries: [] };
        say(`${id}: capture FAILED ${t.capture.error}`);
      }
    }
    writeFileSync(`${OUT}figures/${id}.json`, JSON.stringify(figs));
    t.devices = await renderTalk({ base: srv.base, id, figs, out: OUT, mine, say, ink, only: devices });
    save();
  }
} finally {
  run.ended = new Date().toISOString();
  save();
  await srv.close();
}
say(`report: ${OUT}report.md`);
process.exit(0);
