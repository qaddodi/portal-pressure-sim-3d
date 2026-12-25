// The code the baked chart numbers are made by, as one signature (19 Dec review R7): the bake's import graph, cut at the named STOPS (runtime, UI chrome, the scene's drawing, the decks' words).
// key.ts puts it in the chart files' key; tests/chart-code-sig.test.ts runs the real bake and fails when it reads a file outside the key.
import { fileURLToPath } from 'node:url';
import { graph, bakeSig } from './bake-sig.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
/** The bake's entry: it reaches every data function (the deck's states, curves, ladders, tables, the all-patients series, the notes). */
export const CHART_ENTRY = 'src/ui/charts/baked/make.ts';

/** Where the walk stops, each with its reason (a file under one is never part of the key, and what only it reaches is not walked). */
export const STOPS = /** @type {[RegExp, string][]} */ ([
  [/^src\/(clock|looks|boot|pwa)\//, 'runtime: the frame clock, the looks, the boot and the offline worker draw and schedule; they make no number'],
  [/^src\/engine\/hales\//, 'the pinned engine: its files are in the key by hash (PINNED.json)'],
  [/^src\/engine\/(boot|client|index|pool|store|worker|baked-gate|baked-url|vessel-texture)\.ts$/, 'the engine\'s page plumbing (the worker client and its store); the bake runs the core in node'],
  [/^src\/decks\/(?!source\.ts$|hp\/numbers\.ts$|hp\/types\.ts$)/, 'the decks\' words: the deck\'s own signature (deckSig) covers them'],
  [/^src\/scene\/(?!lenses\/|vessels\/network|anatomy\/(placed|whole|vessels|source)|circuit\/(data|course|paths))/, 'the scene\'s drawing (meshes, cameras, shaders, labels, devices); only its data tables a chart reads are walked'],
  [/\.(tsx|css)$/, 'React and CSS: they draw what the data says'],
  [/^src\/ui\/(shell|surface|menu|settings|cards|talk\/(?!table-)|keys|case|debug|capture|a11y|search|deck\/(?!fromOldLink))/, 'the app\'s chrome: shells, menus, cards and keys draw and decide, they make no chart number'],
]);
export const stopReason = (rel) => STOPS.find(([re]) => re.test(rel))?.[1] ?? null;
const rel = (r) => r.replace(/^\//, '');

/** The files the signature covers (relative paths). */
export function chartCodeFiles() { return graph(CHART_ENTRY, (r) => stopReason(rel(r)) !== null).map((f) => f.slice(root.length)); }

let memo;
/** The signature (a short hex word). */
export function chartCodeSig() { return (memo ??= bakeSig(CHART_ENTRY, [], (r) => stopReason(rel(r)) !== null).slice(0, 16)); }
