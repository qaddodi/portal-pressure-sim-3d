// Each slide owns the trichrome stain (Mohammad, 30 Nov 2026: "make sure the slides know when to turn on and off trichrome cuz I saw that if I have it on then all lobule slides have it").
// Every slide of every deck, as the talk plays it (the overlay and the cut slides laid on): the stain is on exactly where the slide names it, whatever the viewer has on in the Layers menu,
// and the slides that name it are the trichrome teaching slides. Node only: the scene's own ease (TRI_EASE_MS, tests/trichrome.test.ts) carries every change, so nothing snaps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AG_IDS, loadAgDeck } from '../src/decks/ag/index.ts';
import { RW_IDS } from '../src/decks/rw/copied/index.ts';
import { HP_IDS, loadHpDeck } from '../src/decks/hp/index.ts';
import { loadSource } from '../src/decks/source.ts';
import { withOverlay } from '../src/decks/overlay.ts';
import type { CopiedDeck } from '../src/decks/hp/types.ts';
import { layersOf, layersWant } from '../src/ui/deck/procs-plan.ts';
import { readiness } from '../src/decks/hp/hooks.ts';

const decks: CopiedDeck[] = [];
for (const id of AG_IDS) decks.push(withOverlay((await loadAgDeck(id)) as never));
for (const id of RW_IDS) decks.push(withOverlay((await loadSource(id)) as never));
for (const id of HP_IDS) decks.push(withOverlay(await loadHpDeck(id)));
const rows = decks.flatMap((d) => d.slides.map((s) => ({ key: `${d.id}/${s.id}`, s })));

/** The trichrome teaching slides (30 Nov 2026), and the two lobule slides whose words are about collagen (14 Dec 2026: decks/lobule-stain.ts). */
const STAINED = ['lobule/stain', 'lobule/schisto-stain', 'lobule/cirr-stain', 'lobule/sos-stain', 'ncph/psvd-stain', 'ncph/psvd-nodules-trichrome', 'stiffness/fibrosis-lobule', 'masld/regress-lobule'];

test('the stain is on exactly on the slides that name it, with the viewer\'s switch on or off', () => {
  assert.ok(rows.length > 400, `only ${rows.length} slides read`);
  for (const viewerOn of [true, false]) {
    for (const { key, s } of rows) {
      const want = layersWant({ lymph: true, zones: false, bile: true, trichrome: viewerOn, reticulin: false, hne: false }, s);
      assert.equal(want.trichrome, layersOf(s).includes('trichrome'), `${key} (viewer ${viewerOn ? 'on' : 'off'})`);
    }
  }
});

test('the slides that name the stain are the trichrome teaching slides, each in the lobule, each wired', () => {
  const named = rows.filter((r) => layersOf(r.s).includes('trichrome')).map((r) => r.key).sort();
  assert.deepEqual(named, [...STAINED].sort());
  for (const k of STAINED) {
    const { s } = rows.find((r) => r.key === k)!;
    assert.match(String(s.cam), /^lobule/, `${k} is framed in the lobule`);
    assert.ok(readiness(s as never).wired, `${k} plays whole`);
  }
});

test('Sites Cirrhosis carries a Gross / Trichrome stain row (17 Dec 2026): the presenter picks, the model is left alone, the notes print one figure for each', async () => {
  const sites = withOverlay((await loadSource('sites')) as never), twice = withOverlay(sites);
  const slide = (d: CopiedDeck) => d.slides.find((s) => s.id === 'sin')!;
  assert.deepEqual(slide(twice).compare, slide(sites).compare, 'laid on twice, the row is laid once');
  const { controlsOf, howOf } = await import('../src/decks/controls.ts');
  const c = controlsOf(slide(sites))!.compare!;
  assert.deepEqual(c.opts.map((o) => [o.label, o.how, o.stain, !!o.own]), [['Gross', 'stain', 'gross', true], ['Trichrome', 'stain', 'trichrome', false]]);
  assert.equal(c.noun, 'Stain');
  assert.equal(howOf(slide(sites).compare as never, 1), 'stain');
  const { movesModel } = await import('../src/ui/talk/controls-run.ts');
  assert.ok(c.opts.every((o) => !movesModel(o)), 'a stain button never moves the model');
  assert.ok(!layersOf(slide(sites)).includes('trichrome'), 'the slide itself opens unstained: the pick is the presenter\'s');
  const { buttonStates } = await import('../src/ui/deck/figures/states.ts');
  const st = buttonStates({ controls: controlsOf(slide(sites)), scene: undefined } as never)!;
  assert.deepEqual(st.map((b) => [b.label, b.own, b.other]), [['Gross', true, null], ['Trichrome', false, null]], 'two figures print, both the same patient');
  // (the stained panel is keyed by tissue: no pressure readings beside its names, the scale kept to panel a, its own two colours named)
  const { stampState, withoutPressures } = await import('../src/ui/deck/figures/states.ts');
  assert.equal(st[1]!.lens, 'stain');
  assert.notEqual(st[0]!.lens, 'stain');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><g data-name="1 2 3 4 5"><text>Sinusoids</text><text>+16 mmHg</text></g></svg>';
  assert.equal(withoutPressures(svg).includes('mmHg'), false);
  assert.ok(withoutPressures(svg).includes('Sinusoids'));
  const ask = { block: 'sin#2', of: 'sin', slide: 'sin', lens: 'stain', at: { k: 'end' }, label: 'Trichrome', button: { k: 1, of: 2, label: 'Trichrome', own: false } };
  assert.ok(!stampState(svg, ask as never).includes('mmHg'));
  const { figKeyHTML } = await import('../src/ui/deck/handout.ts');
  assert.match(figKeyHTML('stain'), /Collagen[\s\S]*Hepatocytes/);
});
