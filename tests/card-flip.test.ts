// The flip button and a card's back (docs/approved/card-edit.md, owner's pick D1, 1 Dec 2026): a card with a choice turns over to its settings in the same box. Pins: which cards have a
// back, that the settings are kept with the card, and that the back is laid over the picture's place without ever sizing the card (the picture stays mounted under it).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARD_IDS, HAS_BACK, hasBack } from '../src/ui/widgets/catalogue-list.ts';
import { DEFAULT_TUNE, useWidgets } from '../src/ui/widgets/store.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('only a card with a choice of its own has a back: Doppler, FibroScan, Endoscopy, the ascites card (card-controls.md A1) the vessel cross-section, the stent Child–Pugh and MELD (its labs) and What if (the setting it sweeps)', () => {
  assert.deepEqual([...HAS_BACK], ['doppler', 'fibroscan', 'endoscopy', 'abdomen', 'lumen', 'stent', 'scores', 'whatif']);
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

test('the whole card turns (D1), eased, and fades under Reduce Motion; it is written with the Web Animations API, never a timer; the back says what it is', () => {
  const tsx = read('src/ui/widgets/Flip.tsx'), ui = read('src/ui/widgets/WidgetsUi.tsx');
  assert.match(tsx, /rotate: 'y 90deg'/);
  assert.match(tsx, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(tsx, /setTimeout|requestAnimationFrame/);
  assert.match(ui, /useFlip\(id, \(\) => own\.current\)/, 'the target is the card itself, not its picture');
  assert.match(read('src/ui/talk/SlideFlip.tsx'), /closest<HTMLElement>\('\.pz-data'\)/, 'on a slide, the whole data card');
  assert.match(tsx, /Settings for this card/);
  assert.match(tsx, /title="Card settings"/);
  const css = read('src/ui/widgets/flip.css');
  assert.match(css, /pointer: coarse[^}]*\.wg-flip svg \{ width: 24px/);
  assert.match(css, /\.wg-back \{[^}]*justify-content: center/, 'the rows stand in the middle of the back\'s room');
});

test('one Vessel row for the Doppler and the cross-section: full names, grouped, in a glass menu', async () => {
  const { VESSEL_GROUPS } = await import('../src/ui/widgets/vessel-groups.ts');
  assert.deepEqual(VESSEL_GROUPS.map((g) => g.group), ['Portal', 'Hepatic veins and IVC', 'Arteries', 'Shunts and collaterals']);
  const all = VESSEL_GROUPS.flatMap((g) => g.vessels);
  assert.equal(all.length, 19, 'every vessel the probe can sample, once');
  assert.ok(all.every((v) => v.name.length > 3 && !/^[A-Z]{2,4}( |$)/.test(v.name) || v.name === 'TIPS' || v.name === 'DIPS' || v.name === 'IVC'), 'full names, not codes');
  const flip = read('src/ui/widgets/Flip.tsx');
  assert.equal((flip.match(/<VesselMenu /g) ?? []).length, 2);
  assert.doesNotMatch(flip, /aria-label="Vessel" value=/, 'no native Vessel select');
});

test('the cross-section card shows the vessel its back chose, the main portal vein until then, and is named for any vessel', () => {
  assert.equal(DEFAULT_TUNE.lumen.vessel, 'PV_TRUNK');
  useWidgets.getState().setTune('lumen', { vessel: 'RHV_IVC' });
  assert.equal(useWidgets.getState().tune.lumen?.vessel, 'RHV_IVC');
  const cat = read('src/ui/widgets/catalogue.tsx'), flip = read('src/ui/widgets/Flip.tsx');
  assert.match(cat, /<LumenCard params=\{[^}]*\} vessel=\{vessel\} \/>/);
  assert.match(flip, /setTune\(\{ vessel: id \}\)/);
  assert.match(read('src/ui/widgets/catalogue-list.ts'), /name: 'Vessel cross-section'/);
});

test('a slide\'s Doppler, cross-section, FibroScan and scope cards wear the same backs; a slide\'s choice lives for that slide only', async () => {
  const { SLIDE_BACK, slideDefaults } = await import('../src/ui/talk/slide-tune.ts');
  const { useSlideTune } = await import('../src/ui/talk/slide-tune.ts');
  assert.deepEqual({ ...SLIDE_BACK }, { doppler: 'doppler', lumen: 'lumen', fibroscan: 'fibroscan', scope: 'endoscopy', wall: 'endoscopy' });
  for (const id of Object.values(SLIDE_BACK)) assert.ok(hasBack(id), `${id} has a back`);
  assert.deepEqual(slideDefaults({ kind: 'lumen', vessel: 'TIPS' }).lumen, { vessel: 'TIPS' });
  assert.deepEqual(slideDefaults({ kind: 'fibroscan', organ: 'spleen' }).fibroscan, { organ: 'spleen' });
  assert.deepEqual(slideDefaults({ kind: 'wall' }).endoscopy, { view: 'wall' });
  assert.deepEqual(slideDefaults({ kind: 'scope' }).endoscopy, { view: 'scope' });
  const st = useSlideTune.getState();
  st.set('a/1', 'lumen', { vessel: 'RHV_IVC' });
  assert.deepEqual(useSlideTune.getState().tunes.lumen, { vessel: 'RHV_IVC' });
  useSlideTune.getState().set('a/2', 'fibroscan', { organ: 'spleen' });
  assert.equal(useSlideTune.getState().tunes.lumen, undefined, 'another slide starts clean');
  useSlideTune.getState().reset('a/1');
  assert.equal(useSlideTune.getState().key, 'a/2', 'a slide that is not up resets nothing');
  useSlideTune.getState().reset('a/2');
  assert.deepEqual(useSlideTune.getState().tunes, {});
  const body = read('src/ui/talk/ToolCardBody.tsx'), flip = read('src/ui/talk/SlideFlip.tsx');
  assert.match(body, /<SlideFlip deck=\{deck\} slide=\{slide\}><ToolBody/, 'every slide card is wrapped');
  assert.match(flip, /createPortal\(/, 'the back and the button are laid in the card\'s box, not around it');
  assert.match(flip, /card && !paper/, 'no button on paper');
  assert.doesNotMatch(read('src/ui/talk/slide-flip.css'), /(?<!-)(width|height)\s*:/, 'nothing sizes the card');
});

test('rec 25: one words control and one row for every back, the back is named by its card, and a cancelled turn cannot leave the button dead', () => {
  const flip = read('src/ui/widgets/Flip.tsx'), stent = read('src/ui/widgets/stent.tsx');
  assert.doesNotMatch(flip, /function Words/); assert.doesNotMatch(stent, /function Words/);
  assert.match(flip, /from '\.\/back-parts\.tsx'/); assert.match(stent, /from '\.\/back-parts\.tsx'/);
  assert.match(flip, /aria-label=\{`\$\{nameOf\(id\)\} settings`\}/);
  assert.match(flip, /clock\.after\(\(\) => \{ busy\.current = false; \}/);
});
