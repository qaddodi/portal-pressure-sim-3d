// The widget card system is gone (owner, 2 Dec 2026: "delete it yes"): the Cards gallery, the Mac pinned column, the phone Cards sheet, Readings pins, the Cards switch in
// Settings > Diagnostics and the C key. This pins the general rule, not one file: nothing in src or tests may bring any of it back or name it, and the pieces a slide's card
// needs (the flip backs, the tune type) live under src/ui/cards/back, owned by the slide cards. Node only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { decideKey } from '../src/ui/keys/keymap.ts';

const walk = (d: string, out: string[] = []): string[] => {
  for (const f of readdirSync(d, { withFileTypes: true })) {
    const p = `${d}/${f.name}`;
    if (f.isDirectory()) { if (f.name !== 'node_modules' && p !== 'src/engine/hales') walk(p, out); } else if (/\.(ts|tsx|css|json)$/.test(f.name)) out.push(p);
  }
  return out;
};
const SRC = walk('src');
const SELF = 'tests/widget-cards-deleted.test.ts';

test('the widget folder is gone, and nothing imports it', () => {
  assert.equal(existsSync('src/ui/widgets'), false, 'src/ui/widgets must not exist');
  for (const f of [...SRC, ...walk('tests').filter((x) => x !== SELF)]) {
    assert.doesNotMatch(readFileSync(f, 'utf8'), /from '[^']*\/widgets\//, `${f} imports a widgets/ module`);
  }
});

test('no code or style names the widget cards\' surfaces or their store', () => {
  const BANNED = /\bwg-card\b|\bwg-col\b|\bwg-gallery\b|\bwg-foot\b|\bwg-rt\b|\bwg-pin|\bshowCards\b|\buseWidgets\b|\bWidgetsUi\b|\bWidgetCard\b|\bpinnedCards\b|\bCardsSheet\b/;
  for (const f of SRC) assert.doesNotMatch(readFileSync(f, 'utf8'), BANNED, `${f} names a widget card surface`);
});

test('the C key is nobody\'s and Settings keeps no Cards switch', () => {
  const ctx = { target: 'page' as const, searchOpen: false, sheetOpen: false, talk: false, keysOn: true };
  for (const key of ['c', 'C']) assert.equal(decideKey({ key }, ctx)?.type ?? null, null, `${key} does nothing`);
  assert.doesNotMatch(readFileSync('src/state/settings.ts', 'utf8'), /showCards/);
  assert.doesNotMatch(readFileSync('src/ui/settings/depth-rows.ts', 'utf8'), /Cards/);
});

test('the slide cards\' flip backs are kept, under cards/back', () => {
  for (const f of ['Flip.tsx', 'flip.css', 'controls.css', 'tunes.ts', 'VesselMenu.tsx']) assert.ok(existsSync(`src/ui/cards/back/${f}`), f);
});

test('the widget cards\' saved pins are taken off a device once, with every other retired key', async () => {
  const kept = new Map([['pps3d.widgets.v1', '{"pinned":["a"]}'], ['pps3d.settings.v1', '{}']]);
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); }, removeItem: (k: string) => { kept.delete(k); } };
  const { RETIRED_KEYS } = await import('../src/state/settings.ts');
  assert.ok(RETIRED_KEYS.includes('pps3d.widgets.v1'));
  assert.equal(kept.has('pps3d.widgets.v1'), false, 'the old pins are gone after the first read');
  assert.equal(kept.has('pps3d.settings.v1'), true, 'a live key is left alone');
});

test('nothing the widgets alone set is left: no rest gate, no Before-line fade, no widget sizing options', () => {
  const GONE = /\buseRest\b|\buseEngineAwake\b|\buseBeforeFade\b|\bBeforeFade\b|\bstopsFade\b|\bbeforeFade\b|\btallestOf\b|\btrialFrameAtTallest\b|\bnoTrialFrame\b|\buseHoldEsc\b|\bchangeAhead\b|\bonBeforeChange\b|\bnoteAround\b/;
  for (const f of SRC) assert.doesNotMatch(readFileSync(f, 'utf8'), GONE, `${f} reads a mechanism only the widget cards used`);
  assert.equal(existsSync('src/ui/charts/before-fade.ts'), false);
  assert.equal(existsSync('src/ui/charts/thennow'), false);
});

test('the four live-model path cards are gone: no `model` patient, no off / none / g1 / first / resp outcome, no live-only words', async () => {
  const dir = 'src/ui/charts/path/algos';
  for (const f of ['ascites', 'pvtocc', 'stopcarv', 'holdcarv']) {
    const s = readFileSync(`${dir}/${f}.generated.js`, 'utf8');
    assert.ok(!/\.model\b|patient\??\.model|model: true|the gallery card|live: true \}/.test(s), `${f} still reads a patient that carries \`model\``);
    assert.ok(!/No ascites in the model|No clot in the model|Not on carvedilol|Responding to diuretics|First line: sodium/.test(s), `${f} still says a live-only reading`);
  }
  const { PATHS, OUTCOMES } = await import('../src/ui/charts/path/model.ts');
  void PATHS;
  const O = OUTCOMES as Record<string, readonly string[]>;
  assert.deepEqual([...O.ascites!], ['tips', 'lt', 'drain']);
  assert.deepEqual([...O.pvtocc!], ['min', 'par', 'com']);
  assert.deepEqual([...O.stopcarv!], ['stop', 'keep', 'ctx']);
  assert.deepEqual([...O.holdcarv!], ['low', 'okk', 'back']);
});
