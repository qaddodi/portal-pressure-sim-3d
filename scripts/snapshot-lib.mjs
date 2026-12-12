// The pure parts of the snapshot runner (scripts/snapshot.mjs, docs/snapshot.md): the command line, the numbers a benchmark reports, the file names, an atomic write, the contact sheet.
// Nothing here starts a browser or a server, so tests/snapshot-runner.test.ts loads it in Node.
import { writeFileSync, renameSync, rmSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname } from 'node:path';
import { DEVICES } from '../src/ui/debug/devices.ts';
import { DESKTOP, SETS } from './snapshot-manifest.ts';

/** The screen a set is taken on: `desktop` (1200 x 820 at pixel ratio 1, the timing size) or one of the repository's own device ids. */
export function deviceOf(id) {
  if (id === DESKTOP.id) return { ...DESKTOP };
  const d = DEVICES.find((x) => x.id === id);
  return d ? { id: d.id, w: d.w, h: d.h, dpr: d.dpr, touch: d.touch, phone: d.phone } : null;
}

/** The command line as plain choices; throws a plain sentence for a wrong one. */
export function parseArgs(argv) {
  const o = { base: '', set: 'smoke', device: 'desktop', benchmark: false, out: '', baseline: '', shots: 20, boots: 1, probes: true, noSandbox: false, startCapMs: 300000, shotCapMs: 120000, microCapMs: 17 * 60 * 1000, dpr: 0, headed: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], next = () => { const v = argv[++i]; if (v === undefined) throw new Error(`${a} needs a value`); return v; };
    if (a === '--base') o.base = next();
    else if (a === '--set') o.set = next();
    else if (a === '--device') o.device = next();
    else if (a === '--benchmark') o.benchmark = true;
    else if (a === '--out') o.out = next();
    else if (a === '--baseline') o.baseline = next();
    else if (a === '--shots') o.shots = Math.max(1, Math.min(200, Math.floor(Number(next())) || 20));
    else if (a === '--boots') o.boots = Math.max(1, Math.min(10, Math.floor(Number(next())) || 1));
    else if (a === '--no-probes') o.probes = false;
    else if (a === '--no-sandbox') o.noSandbox = true;
    else if (a === '--start-cap') o.startCapMs = Math.max(10, Number(next()) || 300) * 1000;
    else if (a === '--dpr') o.dpr = Math.max(1, Math.min(3, Number(next()) || 1));
    else if (a === '--micro-cap') o.microCapMs = Math.max(60, Number(next()) || 1020) * 1000;
    else if (a === '--shot-cap') o.shotCapMs = Math.max(10, Number(next()) || 120) * 1000;
    else if (a === '--') continue;
    else throw new Error(`unknown option ${a}`);
  }
  if (!SETS.some((s) => s.id === o.set)) throw new Error(`unknown set ${o.set} (known: ${SETS.map((s) => s.id).join(', ')})`);
  if (!deviceOf(o.device)) throw new Error(`unknown device ${o.device} (known: desktop, ${DEVICES.map((d) => d.id).join(', ')})`);
  if (o.base && !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?\//.test(o.base) && !/\/preview\//.test(o.base)) throw new Error('--base must be a local address or the preview copy (the debug tools do not open anywhere else)');
  return o;
}

/** Median and 95th percentile (nearest rank) of a list of numbers; null for none. */
export function summary(xs) {
  const v = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const at = (p) => v[Math.min(v.length - 1, Math.max(0, Math.ceil(p * v.length) - 1))];
  return { n: v.length, min: v[0], median: v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2, p95: at(0.95), max: v[v.length - 1], mean: v.reduce((s, x) => s + x, 0) / v.length };
}

export const sha = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 16);
export const ms1 = (x) => Math.round(x * 10) / 10;

/** A file written whole or not at all: a temporary name, then a rename. A picture is only ever written for a target the page vouched for. */
export function writeAtomic(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  try { writeFileSync(tmp, data); renameSync(tmp, path); } catch (e) { try { rmSync(tmp, { force: true }); } catch { /* nothing to clean */ } throw e; }
}

/** What an A, B, A pair must agree on, from two shots' own JSON: the model, the camera and size, the cards. Returns the reasons it does not (empty when it does). */
export function sameStateReasons(a, b) {
  const out = [];
  for (const k of ['modelKey', 'renderKey', 'layoutKey', 'actualView', 'actualPreset']) if (a.ticket?.[k] !== b.ticket?.[k]) out.push(`${k} differs`);
  return out;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** The contact sheet: for each target the baseline, this run's picture, the difference and, for a target that failed, why. `thumb(path)` makes a small data: URL (the sheet opens on its own). */
export function contactSheet(run, rows, thumb) {
  const cell = (path, label) => (path ? `<figure><img src="${thumb(path)}" alt=""><figcaption>${esc(label)}</figcaption></figure>` : '');
  const body = rows.map((r) => `<section${r.ok ? '' : ' class="bad"'}><h3>${esc(r.id)} <span>${esc(r.note)}</span></h3><div>${cell(r.baseline, 'baseline')}${cell(r.candidate, 'this run')}${cell(r.diff, 'difference')}${r.ok ? '' : `<p>${esc(r.reason)}</p>`}</div></section>`).join('\n');
  return `<!doctype html><meta charset="utf-8"><title>Snapshots ${esc(run.id)}</title><style>body{font:14px system-ui;margin:16px;background:#f2f1ee;color:#1b1b1d}section>div{display:flex;gap:8px;align-items:flex-start}`
    + 'figure{margin:0;flex:1;min-width:0;max-width:720px}img{width:100%;display:block;background:#ddd}h3 span{font-weight:400;opacity:.7}.bad h3{color:#c8282e}figcaption{font-size:11px;opacity:.7}p{max-width:40em}</style>'
    + `<h1>Snapshots ${esc(run.id)}</h1><p>${esc(run.set)} on ${esc(run.device)}, ${esc(run.renderer)}; build ${esc(run.commit)}. ${rows.filter((r) => r.ok).length} of ${rows.length} taken.</p>\n${body}`;
}
