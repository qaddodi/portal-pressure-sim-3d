// The flip button and a card's back (docs/approved/card-edit.md, owner's pick D1, 1 Dec 2026): a card with a choice turns over to its settings in the same box. Pins: which cards have a
// back, that the settings are kept with the card, and that the back is laid over the picture's place without ever sizing the card (the picture stays mounted under it).
import './cards-on.ts';   // (Cards is shelved, off by default: this tests the cards themselves, so it turns them on first)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARD_IDS, HAS_BACK, hasBack } from '../src/ui/widgets/catalogue-list.ts';
import { DEFAULT_TUNE, useWidgets } from '../src/ui/widgets/store.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('only a card with a choice of its own has a back: Doppler, FibroScan, Endoscopy, the ascites card (card-controls.md A1) the vessel cross-section, the stent Child–Pugh and MELD (its labs) and What if (the setting it sweeps); of rec 80, the blood card (where it goes or comes from) and the Baveno VIII path card (which path)', () => {
  assert.deepEqual([...HAS_BACK], ['flows', 'doppler', 'fibroscan', 'endoscopy', 'abdomen', 'lumen', 'stent', 'path', 'scores', 'whatif']);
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
  // (a gallery card far from the view draws neither yet, Fable rec 47; once near, the picture is always rendered and the back is added over it)
  assert.match(ui, /\{near \? <SlidePicture id=\{id\} square=\{square\} \/> : null\}\n\s*\{near && fl\.face === 'back'/, 'the picture is always rendered; the back is added over it');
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
  assert.match(css, /pointer: coarse[^}]*\.wg-flip :is\(svg, \.sh-ic, \.ic\) \{ width: 24px/);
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

// Fable recs 57, 58 and 59 (1 Dec 2026): backs on slide cards only where the slide offers the choice, from what the slide shows; the Child–Pugh and MELD back on the one words control and path; the Vessel menu.
test('rec 57: a slide card has a back only where its own tool offers the choice, and the back starts from what the slide shows (every slide of every deck)', async () => {
  const { AG_IDS, loadAgDeck } = await import('../src/decks/ag/index.ts');
  const { HP_IDS, loadHpDeck } = await import('../src/decks/hp/index.ts');
  const { RW_IDS } = await import('../src/decks/rw/copied/index.ts');
  const { loadSource } = await import('../src/decks/source.ts');
  const { SLIDE_BACK, slideDefaults, slideOffers } = await import('../src/ui/talk/slide-tune.ts');
  type Rec = Record<string, unknown>;
  const slides: { at: string; s: Rec }[] = [];
  for (const id of AG_IDS) for (const s of (await loadAgDeck(id)).slides) slides.push({ at: `${id}/${s.id}`, s: s as unknown as Rec });
  for (const id of HP_IDS) for (const s of (await loadHpDeck(id)).slides) slides.push({ at: `${id}/${s.id}`, s: s as unknown as Rec });
  for (const id of RW_IDS) for (const s of (await loadSource(id)).slides) slides.push({ at: `${id}/${s.id}`, s: s as unknown as Rec });
  const offered: Record<string, number> = {};
  for (const { at, s } of slides) {
    const tool = s.tool as Rec | undefined, kind = tool ? String(tool.kind) : null;
    if (!tool || !kind || !(kind in SLIDE_BACK)) { assert.equal(slideOffers(kind, tool, s.tiles), false, `${at}: no back on a slide with no such tool`); continue; }
    const yes = slideOffers(kind, tool, s.tiles), d = slideDefaults(tool);
    if (yes) offered[kind] = (offered[kind] ?? 0) + 1;
    if (kind === 'fibroscan') {
      const both = Array.isArray(s.tiles) && s.tiles.includes('lsm') && s.tiles.includes('ssm');
      assert.equal(yes, both, `${at}: FibroScan's organ is offered only where the tiles name both organs`);
      assert.equal(d.fibroscan?.organ, tool.organ === 'spleen' ? 'spleen' : 'liver', `${at}: the back starts from the slide's organ`);
    }
    if (kind === 'doppler') {
      assert.equal(yes, tool.probe !== 'scope', `${at}: the EUS slide (the scope is the probe) has no Doppler back`);
      assert.equal(d.doppler?.mode, tool.mode === 'color' ? 'velocity' : tool.mode ?? 'spectrum', `${at}: the Doppler back starts from the slide's display, not the widget's Spectrum`);
    }
    if (kind === 'lumen') {
      assert.equal(yes, tool.name == null && tool.site == null && tool.was == null, `${at}: a cross-section that names its place or its before has no vessel choice`);
      assert.equal(d.lumen?.vessel, (tool.vessel as string | undefined) ?? 'PV_TRUNK');
    }
    if (kind === 'scope' || kind === 'wall') assert.equal(yes, false, `${at}: no slide offers both the scope and the wall`);
  }
  assert.ok(offered.doppler! > 30 && offered.lumen! >= 4 && offered.fibroscan === 2, JSON.stringify(offered));
  // (the probe a back moved goes back to the slide's own vessel when the slide is left)
  assert.match(read('src/ui/talk/SlideFlip.tsx'), /setDopplerProbe\(ownVessel\)/);
});

test('rec 58: the Child–Pugh and MELD back is the words control of every other back, through the one tune path, with no browser select', () => {
  const flip = read('src/ui/widgets/Flip.tsx'), a = flip.indexOf('function ScoresBack'), body = flip.slice(a, flip.indexOf('function WhatIfBack'));
  assert.doesNotMatch(body, /<select|<option|useWidgets|setTune\(/, 'no select and no straight write to the kept settings');
  assert.match(body, /useTuneOf\('scores'\)/);
  assert.equal((body.match(/<Words/g) ?? []).length, 2, 'the labs and the encephalopathy are the words control');
});

test('rec 59: the Vessel menu closes when the page moves under it, takes the focus and the arrow keys, and keeps a crisp edge', () => {
  const tsx = read('src/ui/widgets/VesselMenu.tsx'), css = read('src/ui/widgets/flip.css');
  assert.match(tsx, /addEventListener\('scroll', away, true\)/); assert.match(tsx, /addEventListener\('resize', away\)/);
  assert.match(tsx, /'ArrowDown'/); assert.match(tsx, /'ArrowUp'/); assert.match(tsx, /\.focus\(/);
  assert.doesNotMatch(css, /\.wg-vmenu[^}]*mask-image/, 'no fade to nothing over the menu\'s foot');
});
