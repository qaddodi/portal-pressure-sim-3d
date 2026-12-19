// The code the baked chart numbers are made by, as one signature (19 Dec review R7). The key of a chart file (src/ui/charts/baked/key.ts) used to be the pinned engine's files, the deck's words and
// a hand-bumped BAKE_VERSION, so a curve, ladder or table change that nobody remembered to bump served the old numbers. It now holds the signature of the bake's own import graph, as the skin, weld,
// organ and patient bakes do (scripts/bake-sig.mjs), cut where the code stops being the data's: the clock, looks and boot (runtime), the engine's worker plumbing, the React and CSS of the UI, the scene's
// drawing, and the decks' words (the deck's own signature, deckSig). The pinned engine's files are in the key already. tests/chart-code-sig.test.ts loads the real bake and fails when it reads a file that
// is neither in this graph nor named here as a stop, so the cut cannot drift.
import { fileURLToPath } from 'node:url';
import { graph, bakeSig } from './bake-sig.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
/** The bake's entry: it reaches every data function (the deck's states, curves, ladders, tables, the all-patients series, the notes). */
export const CHART_ENTRY = 'src/ui/charts/baked/make.ts';

/** Where the walk stops, each with its reason (a file under one is never part of the key, and what only it reaches is not walked). */
export const STOPS = [
  [/^src\/(clock|looks|boot|pwa)\//, 'runtime: the frame clock, the looks, the boot and the offline worker draw and schedule; they make no number'],
  [/^src\/engine\/hales\//, 'the pinned engine: its files are in the key by hash (PINNED.json)'],
  [/^src\/engine\/(boot|client|index|pool|store|worker|baked-gate|baked-url|vessel-texture)\.ts$/, 'the engine\'s page plumbing (the worker client and its store); the bake runs the core in node'],
  [/^src\/decks\/(?!source\.ts$|hp\/numbers\.ts$|hp\/types\.ts$)/, 'the decks\' words: the deck\'s own signature (deckSig) covers them'],
  [/^src\/scene\/(?!lenses\/|vessels\/network|anatomy\/(placed|whole|vessels|source)|circuit\/(data|course|paths))/, 'the scene\'s drawing (meshes, cameras, shaders, labels, devices); only its data tables a chart reads are walked'],
  [/\.(tsx|css)$/, 'React and CSS: they draw what the data says'],
  [/^src\/ui\/(shell|surface|menu|settings|cards|talk\/(?!table-)|keys|case|debug|capture|a11y|search|deck\/(?!from2d))/, 'the app\'s chrome: shells, menus, cards and keys draw and decide, they make no chart number'],
];
export const stopReason = (rel) => STOPS.find(([re]) => re.test(rel))?.[1] ?? null;
const rel = (r) => r.replace(/^\//, '');

/** The files the signature covers (relative paths). */
export function chartCodeFiles() { return graph(CHART_ENTRY, (r) => stopReason(rel(r)) !== null).map((f) => f.slice(root.length)); }

let memo;
/** The signature (a short hex word). */
export function chartCodeSig() { return (memo ??= bakeSig(CHART_ENTRY, [], (r) => stopReason(rel(r)) !== null).slice(0, 16)); }
