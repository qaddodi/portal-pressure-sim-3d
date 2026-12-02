// The Endoscopy tab is the scope's views only (owner, 2 Dec 2026: "Remove wall mechanics so it's just scope views"). Wall mechanics (the varix's cross-section under Laplace's law, 2D's
// createVarixWall) is gone at its root: no switch choice, no view, no model or geometry, no words, no card back, no slide tool and no styles. Each rule below reads the table or tree the app
// is built from, so a slide, a back or a switch that brings it back fails here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { GASTRIC_WORDS } from '../src/ui/tests/endo/gastric.ts';
import { useScope } from '../src/ui/tests/endo/scope-state.ts';
import { INSTRUMENT_TOOLS } from '../src/decks/charts.ts';
import { INSTRUMENTS, planOf } from '../src/ui/talk/instruments.ts';
import { paneOf } from '../src/ui/talk/pane-load.ts';
import { SLIDE_BACK } from '../src/ui/talk/slide-tune.ts';
import { BACKS } from '../src/ui/cards/back/tunes.ts';
import { TITLE } from '../src/ui/talk/tool-titles.generated.js';
import { ENDO_WORDS } from '../src/ui/tests/copied/endo-words.copied.js';

const root = new URL('..', import.meta.url).pathname;
function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) { if (!/^(node_modules|hales)$/.test(n)) walk(p, out); } else out.push(p);
  }
  return out;
}

test('the Endoscopy switch holds the scope\'s two views and nothing else', () => {
  assert.deepEqual(GASTRIC_WORDS.choices.map(([id]) => id), ['eso', 'gas']);
  assert.deepEqual(GASTRIC_WORDS.choices.map(([, w]) => w), ['Esophagus', 'Stomach']);
  assert.equal('view' in useScope.getState() || 'setView' in useScope.getState(), false, 'the scope\'s store has no second view to switch to');
  assert.equal('views' in ENDO_WORDS || 'wall' in ENDO_WORDS, false, 'no Wall mechanics words');
});

test('the view, its model, its geometry and its test are gone', () => {
  for (const f of ['src/ui/tests/endo/WallView.tsx', 'src/ui/tests/endo/wall.ts', 'src/ui/tests/copied/wall-geometry.copied.js', 'tests/wall-model.test.ts']) {
    assert.equal(existsSync(join(root, f)), false, `${f} is gone`);
  }
});

test('no slide, back or title opens it: the wall is not an instrument a deck can name', async () => {
  assert.equal((INSTRUMENT_TOOLS as readonly string[]).includes('wall'), false);
  assert.equal(INSTRUMENTS.some((i) => (i.kind as string) === 'wall'), false);
  assert.equal('view' in planOf('scope', {}), false, 'a scope slide sets no view');
  assert.equal(paneOf('wall'), null);
  assert.equal('wall' in SLIDE_BACK || 'endoscopy' in BACKS, false, 'the scope\'s card has no back to choose a view on');
  assert.equal('wall' in TITLE, false);
  // every deck, every slide: no tool of kind 'wall'
  const { AG_IDS, loadAgDeck } = await import('../src/decks/ag/index.ts');
  const { HP_IDS, loadHpDeck } = await import('../src/decks/hp/index.ts');
  const { RW_IDS } = await import('../src/decks/rw/copied/index.ts');
  const { loadSource } = await import('../src/decks/source.ts');
  const kinds: [string, unknown][] = [];
  for (const id of AG_IDS) for (const s of (await loadAgDeck(id)).slides) kinds.push([`${id}/${s.id}`, (s.tool as { kind?: unknown } | undefined)?.kind]);
  for (const id of HP_IDS) for (const s of (await loadHpDeck(id)).slides) kinds.push([`${id}/${s.id}`, (s.tool as { kind?: unknown } | undefined)?.kind]);
  for (const id of RW_IDS) for (const s of (await loadSource(id)).slides) kinds.push([`${id}/${s.id}`, (s.tool as { kind?: unknown } | undefined)?.kind]);
  assert.ok(kinds.length > 300, `every slide read (${kinds.length})`);
  for (const [at, k] of kinds) assert.notEqual(k, 'wall', `${at} opens the varix wall`);
  assert.ok(kinds.some(([at, k]) => at === 'pregnancy/scope' && k === 'scope'), 'the pregnancy EGD slide shows the scope');
});

test('no stylesheet or component keeps a rule or a hook for it', () => {
  const files = walk(join(root, 'src')).filter((f) => /\.(css|tsx?|js)$/.test(f));
  const RE = /WallView|wall-view|wall-box|varixwall|data-kind="wall"|createVarixWall\(|wallReadings|pinnedWall|setView\('wall'\)/;
  // (one trace stays: the scope's rules still read `.instrument-view:not(.wall-view)`, now always true, because tests/pop-allow.json names those rules by their selector and is frozen; a rename
  // of its entries is the owner's to allow. Nothing carries the class, so the qualifier selects every scope view.)
  for (const f of files) assert.doesNotMatch(readFileSync(f, 'utf8').replaceAll('.instrument-view:not(.wall-view)', '.instrument-view'), RE, f.slice(root.length));
});
