// The flip button and a card's back (docs/approved/card-edit.md, owner's pick D1, 1 Dec 2026): a card with a choice turns over to its settings in the same box. Pins: which cards have a
// back, that the settings are kept with the card, and that the back is laid over the picture's place without ever sizing the card (the picture stays mounted under it).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARD_IDS, HAS_BACK, hasBack } from '../src/ui/widgets/catalogue-list.ts';
import { DEFAULT_TUNE, useWidgets } from '../src/ui/widgets/store.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('only a card with a choice of its own has a back: Doppler, FibroScan, Endoscopy, the ascites card (card-controls.md A1) the vessel cross-section, the stent and Child–Pugh and MELD (its labs)', () => {
  assert.deepEqual([...HAS_BACK], ['doppler', 'fibroscan', 'endoscopy', 'abdomen', 'lumen', 'stent', 'scores']);
  for (const id of CARD_IDS) assert.equal(hasBack(id), HAS_BACK.includes(id));
});

test('a card\'s settings are kept with it, one set per card, and the defaults are the Doppler card\'s own', () => {
  assert.deepEqual(DEFAULT_TUNE.doppler, { mode: 'spectrum', invert: false, sweep: 3 });
  assert.equal(useWidgets.getState().tune.doppler, undefined);
  useWidgets.getState().setTune('doppler', { mode: 'variance', invert: true, sweep: 12 });
  assert.deepEqual(useWidgets.getState().tune.doppler, { mode: 'variance', invert: true, sweep: 12 });
  assert.deepEqual(useWidgets.getState().pinned, [], 'setting a card does not pin it');
});

test('the back never sizes the card: it is laid over the picture\'s place and the picture stays mounted and the same size under it', () => {
  const css = read('src/ui/widgets/flip.css');
  const rule = (sel: string) => css.match(new RegExp(`${sel.replace(/[.\[\]="> ]/g, (c) => `\\${c}`)}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
  for (const sel of ['.wg-body', '.wg-back']) assert.doesNotMatch(rule(sel), /(?<!-)(width|height)\s*:/, `${sel} sets no size`);
  assert.match(rule('.wg-back'), /position:\s*absolute;\s*inset:\s*0/);
  assert.match(css, /\.wg-body\[data-face="back"\] > \.wg-pic \{ visibility: hidden; opacity: 0; pointer-events: none; \}/, 'the picture is hidden, not removed, by an opacity no child can undo');
  // no part of a picture may set visibility: visible in the widget sheets: it would stand through the back (the TIPS card's chart did, 1 Dec)
  for (const f of ['src/ui/widgets/widgets.css', 'src/ui/widgets/controls.css']) assert.doesNotMatch(read(f).replace(/\/\*[\s\S]*?\*\//g, ''), /visibility:\s*visible/, f);
  const ui = read('src/ui/widgets/WidgetsUi.tsx');
  assert.match(ui, /<SlidePicture id=\{id\} square=\{square\} \/>\n\s*\{fl\.face === 'back'/, 'the picture is always rendered; the back is added over it');
  assert.match(ui, /fl\.can \? <FlipButton/, 'the button is only on a card with a back');
});

test('the turn eases and is a fade under Reduce Motion; it ends on animationend, never a timer', () => {
  const css = read('src/ui/widgets/flip.css'), tsx = read('src/ui/widgets/Flip.tsx');
  assert.match(css, /rotateY\(90deg\)/);
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*wg-turn-fade-out/);
  assert.doesNotMatch(tsx, /setTimeout|requestAnimationFrame/);
  assert.match(tsx, /onAnimationEnd|AnimationEvent/);
});

test('the cross-section card shows the vessel its back chose, the main portal vein until then, and is named for any vessel', () => {
  assert.equal(DEFAULT_TUNE.lumen.vessel, 'PV_TRUNK');
  useWidgets.getState().setTune('lumen', { vessel: 'RHV_IVC' });
  assert.equal(useWidgets.getState().tune.lumen?.vessel, 'RHV_IVC');
  const cat = read('src/ui/widgets/catalogue.tsx'), flip = read('src/ui/widgets/Flip.tsx');
  assert.match(cat, /<LumenCard params=\{[^}]*\} vessel=\{vessel\} \/>/);
  assert.match(flip, /setTune\('lumen', \{ vessel: e\.target\.value \}\)/);
  assert.match(read('src/ui/widgets/catalogue-list.ts'), /name: 'Vessel cross-section'/);
});
