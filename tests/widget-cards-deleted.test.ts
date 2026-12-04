// The widget card system is gone (owner, 2 Dec 2026: "delete it yes"): the Cards gallery, the Mac pinned column, the phone Cards sheet, Readings pins, the Cards switch in
// Settings > Diagnostics and the C key; and on 4 Dec the flip backs the slide cards had kept from them ("Delete. Every. Single shred of evidence that that existed."). This pins
// the general rule, not one file: nothing in src or tests may bring any of it back or name it. Node only.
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

test('every trace of the widgets is gone, the flip backs on a slide\'s card too (owner, 4 Dec 2026: "Delete. Every. Single shred of evidence that that existed.")', () => {
  for (const p of ['src/ui/cards/back', 'src/ui/talk/SlideFlip.tsx', 'src/ui/talk/slide-tune.ts', 'src/ui/talk/slide-flip.css']) assert.equal(existsSync(p), false, `${p} must not exist`);
  // the flip button, the back, its rows and words, the kept settings and their store, the face/back attributes and the classes of every one of them
  const BACK = /\bwg-[a-z]|\bSlideFlip\b|\bFlipButton\b|\bCardBack\b|\buseFlip\b|\buseSlideTune|\bslideOffers\b|\bSLIDE_BACK\b|\bBACKS\b|\bDopTune\b|\bapplyTune\b|\bonTune\b|\buseTuneOf\b|data-flip|data-face|\bbanded\?:|Card settings|cards\/back\//;
  for (const f of SRC) assert.doesNotMatch(readFileSync(f, 'utf8'), BACK, `${f} names a piece of the widgets' flip backs`);
  const tests = walk('tests').filter((x) => x !== SELF && x.endsWith('.ts'));
  for (const f of tests) assert.doesNotMatch(readFileSync(f, 'utf8'), /cards\/back\/|SlideFlip|slide-tune|\bwg-v|\bwg-flip|\bwg-back/, `${f} still tests a piece of the widgets`);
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

// (4 Dec 2026 bug hunt L-5, L-6: after the deletions, search still counted a "Cards" command group as working, the Cards tab kept its icon, and comments, tests and sheets still described the
// flip backs. The words that name the deleted surfaces, anywhere in the code, the scripts or the tutorial, fail here; the approved sheets keep their record of what he rejected.)
test('no code, script or tutorial names a deleted Cards surface or a card\'s settings back', () => {
  const WORDS = /Cards (sheet|gallery|group|tab|switch|button)|card's (settings )?back\b|settings back|pinned column|Readings pins?\b|group === 'Cards'|'Cards'[\]),]/;
  const every = (d: string, out: string[] = []): string[] => {
    for (const f of readdirSync(d, { withFileTypes: true })) {
      const p = `${d}/${f.name}`;
      if (f.isDirectory()) { if (f.name !== 'node_modules' && p !== 'src/engine/hales') every(p, out); } else if (/\.(ts|tsx|css|json|js|mjs|py)$/.test(f.name)) out.push(p);
    }
    return out;
  };
  const files = [...every('src'), ...every('scripts'), ...every('tutorial')].filter((f) => !f.startsWith('scripts/lint-rules'));
  for (const f of files) assert.doesNotMatch(readFileSync(f, 'utf8'), WORDS, `${f} names a deleted Cards surface`);
  assert.doesNotMatch(readFileSync('src/ui/shell/icon-paths.ts', 'utf8'), /^\s*cards:/m, 'the Cards tab\'s icon is gone with the tab');
  assert.doesNotMatch(readFileSync('src/ui/search/wired.ts', 'utf8'), /Cards/, 'search counts no Cards command as working');
});
