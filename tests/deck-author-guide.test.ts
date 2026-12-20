// The author guide (docs/deck-authoring.md) cannot drift from the code (owner, 2 Dec 2026: "is the author guide updated?"). The guide's tables are read here and held to the real schema: the
// fields it names have the home it says, every registry it lists is the registry's own contents, the commit kinds, templates and overlay fields are the code's, every file, test and API it names
// exists, and the facts it states about the deck count and the stain slides are true. A new field, tool, procedure, layer, template or way of asking that the guide does not list fails here,
// so the guide is edited in the same commit as the code. The rule is general: add a registry to REGISTRIES and the guide's row for it is held for good.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FIELD_HOME } from '../src/decks/hp/fields.ts';
import { OVERLAY_FIELDS } from '../src/decks/overlay.ts';
import { TEMPLATES } from '../src/decks/templates.ts';
import { COMMIT_KINDS } from '../src/decks/interact.ts';
import { CHART_TOOLS, INSTRUMENT_TOOLS } from '../src/decks/charts.ts';
import { VISUALS } from '../src/decks/author.ts';
import { PROCEDURE_PLAYS } from '../src/scene/procedures/plays.ts';
import { SLIDE_OWNED_LAYERS } from '../src/ui/deck/procs-plan.ts';
import { OCCLUSIONS } from '../src/scene/procedures/kit/procedure-names.js';
import { OWN_3D_SLIDES } from './own-slides.ts';
import { loadSource } from '../src/decks/source.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { NW_IDS } from '../src/decks/nw/raw.ts';

const root = new URL('../', import.meta.url);
const read = (f: string): string => readFileSync(new URL(f, root), 'utf8');
const guide = read('docs/deck-authoring.md');
const lines = guide.split('\n');

/** The backticked words of a cell or a line. */
const ticks = (s: string): string[] => [...s.matchAll(/`([^`]+)`/g)].map((m) => m[1]!);
/** The rows of the first table after a heading (the cells of each row, header and rule line left out). */
function tableAfter(heading: string): string[][] {
  const at = lines.findIndex((l) => /^#{2,3} /.test(l) && l.replace(/^#+ /, '').startsWith(heading));
  assert.ok(at >= 0, `the guide has no heading "${heading}"`);
  const rows: string[][] = [];
  let seen = false;
  for (const l of lines.slice(at + 1)) {
    if (l.startsWith('|')) { seen = true; rows.push(l.split('|').slice(1, -1).map((c) => c.trim())); } else if (seen) break;
  }
  return rows.slice(2);
}
const same = (a: Iterable<string>, b: Iterable<string>, what: string): void => assert.deepEqual([...new Set(a)].sort(), [...new Set(b)].sort(), what);

/** The registries the guide lists in its registry table: the guide's row must be exactly the registry's contents. */
const REGISTRIES: Record<string, Iterable<string>> = {
  CHART_TOOLS, INSTRUMENT_TOOLS, VISUALS, PROCEDURE_PLAYS, SLIDE_OWNED_LAYERS, COMMIT_KINDS,
  OCCLUSION_HOW: OCCLUSIONS.flatMap((r: { how?: string }) => (r.how ? [r.how] : [])),
};

test('the guide lists each registry it names, and exactly what is in it', () => {
  const rows = tableAfter('What a slide may name');
  same(rows.map((r) => ticks(r[0]!)[0]!), Object.keys(REGISTRIES), 'the registry rows are the registries the test reads: a registry added to one and not the other');
  for (const r of rows) {
    const name = ticks(r[0]!)[0]!;
    same(ticks(r[1]!), REGISTRIES[name]!, `${name}: the guide's values are not the registry's (edit docs/deck-authoring.md with the code)`);
  }
});

test('the fields the guide gives as examples have the home it says, and every home is described', () => {
  const rows = tableAfter('Where a slide\'s fields go');
  same(rows.map((r) => ticks(r[0]!)[0]!), new Set(Object.values(FIELD_HOME)), 'the guide describes every home FIELD_HOME has, and no other');
  for (const r of rows) {
    const home = ticks(r[0]!)[0]!;
    const fields = ticks(r[2]!);
    assert.ok(fields.length > 0, `${home}: the guide gives no example`);
    for (const f of fields) assert.equal(FIELD_HOME[f], home, `${f}: the guide puts it in "${home}" and FIELD_HOME says "${FIELD_HOME[f]}"`);
  }
});

test('the overlay table is the overlay\'s fields', () => {
  same(tableAfter('What the 3D app adds').map((r) => ticks(r[0]!)[0]!), OVERLAY_FIELDS, 'the fields of the overlay table are OVERLAY_FIELDS');
});

test('the template table is TEMPLATES: the names, and each one\'s arguments', () => {
  const rows = tableAfter('Templates');
  same(rows.map((r) => ticks(r[0]!)[0]!), Object.keys(TEMPLATES), 'the templates the guide lists');
  for (const r of rows) {
    const t = TEMPLATES[ticks(r[0]!)[0]!]!;
    same(ticks(r[1]!), [...t.required, ...t.optional], `${t.name}: the arguments`);
    for (const o of t.optional) assert.ok(new RegExp(`optional[^|]*\`${o}\``).test(r[1]!) || r[1]!.includes('optional'), `${t.name}: ${o} is optional`);
  }
});

test('the commit table is the ways of asking', () => {
  same(tableAfter('Questions inside the talk').map((r) => ticks(r[0]!)[0]!), COMMIT_KINDS, 'the commit kinds');
});

test('every file, test and API the guide names exists', () => {
  // (the original repo's own guides are named as such, and are not in this repo)
  const OTHER_REPO = new Set(['docs/deck-authoring-guide.md', 'docs/deck-authoring-quick-guide.md', 'docs/deck-behavior-vision.md']);
  const missing: string[] = [];
  for (const t of ticks(guide)) {
    if (!/^(src|tests|docs|scripts|public)\/[\w./-]+$/.test(t) || OTHER_REPO.has(t)) continue;
    if (!existsSync(new URL(t, root))) missing.push(t);
  }
  assert.deepEqual(missing, [], 'files the guide names that are not there');
  // (a "Pinned by" column names tests by their short name)
  for (const h of ['Adding things', 'Adding a slide to a built-in deck']) {
    for (const r of tableAfter(h)) for (const t of ticks(r[r.length - 1]!)) if (/^[a-z0-9-]+$/.test(t)) assert.ok(existsSync(new URL(`tests/${t}.test.ts`, root)), `${h}: tests/${t}.test.ts is named and is not there`);
  }
  for (const [api, file] of tableAfter('The APIs this guide names').map((r) => [ticks(r[0]!)[0]!, ticks(r[1]!)[0]!] as const)) {
    assert.match(read(file), new RegExp(`export (async )?(function|const) ${api}\\b`), `${api} is not exported by ${file}`);
  }
  assert.match(read('src/ui/shell/features.ts'), /\| 'chart' \|/, 'the Chart is a feature runFeature can run');
});

test('the facts the guide states are the code\'s: the deck count, the display and glue tokens, the stain slides', async () => {
  assert.equal(Number(/\((\d+) of them, and the talks written in 3D\)/.exec(guide)![1]), UI.decks.length - NW_IDS.length, 'the number of built-in decks copied from the original');
  const css = read('src/ui/shell/global.css') + read('src/ui/styles/tokens.css');
  for (const t of ticks(guide).filter((x) => /^--[\w-]+$/.test(x))) assert.ok(css.includes(`${t}:`), `${t} is a token the guide names and no stylesheet defines it`);
  const stain = ticks(lines.find((l) => l.includes('The five stain slides'))!).filter((x) => /^[\w-]+\/[\w-]+$/.test(x));
  same(stain, OWN_3D_SLIDES.filter((k) => /-stain$|\/stain$/.test(k)), 'the stain slides the guide names are the stain slides the app adds');
  for (const k of stain) {
    const [d, s] = k.split('/') as [string, string];
    const slide = (await loadSource(d)).slides.find((x) => x.id === s)!;
    assert.deepEqual((slide as { layers?: unknown }).layers, ['trichrome'], `${k}: the guide says it names layers: ['trichrome']`);
    assert.match(String(slide.cam), /^lobule/, `${k}: the guide says it uses a lobule camera`);
  }
});
