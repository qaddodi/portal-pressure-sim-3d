// The print notes redesign (owner, 1 Dec 2026: print notes recommendations, all A; docs/approved/print-notes.md): the run sheet beside the full notes, the Do line read from each slide,
// two or three questions asked aloud a talk (src/decks/say/asked.ts) with the rest gathered for after the talk, and one notes model (src/ui/deck/notes-model.ts) for the paper and
// the Presenter view. Over every slide of every talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { notesOf, doOf, NOTE_WORDS } from '../src/ui/deck/notes-model.ts';
import { viewsOf } from '../src/ui/deck/presenter-link.ts';
import { ASKED } from '../src/decks/say/asked.ts';
import { sayOf } from '../src/decks/say/index.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import type { Deck } from '../src/decks/schema.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const all = async (): Promise<Deck[]> => Promise.all(IDS.map(async (id) => (await loadBuiltin(id))!));
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const count = (s: string, sub: string) => s.split(sub).length - 1;
const part = (html: string, id: string) => html.slice(html.indexOf(`id="${id}"`), id === 'run' ? html.indexOf('id="full"') : undefined);

test('every talk picks two or three questions to ask aloud, each the question of a slide it has', async () => {
  const decks = await all();
  for (const d of decks) {
    const picks = ASKED[d.id];
    assert.ok(picks && picks.length >= 2 && picks.length <= 3, `${d.id}: two or three picks (${picks?.length ?? 0})`);
    const firsts = new Map(notesOf(d).map((b) => [b.parts[0]!.id, b]));
    for (const p of picks) assert.ok(firsts.get(p)?.asks.length, `${d.id}/${p}: a slide the talk has, with a question`);
  }
  assert.deepEqual(Object.keys(ASKED).filter((k) => !IDS.includes(k)), [], 'no pick names a talk the app does not have');
});

test('the run sheet has one row a slide, the say line, the Do line and Ask on the picked slides only; a part\'s heading never stands apart from its first row', async () => {
  for (const d of await all()) {
    const html = handoutHTML(d, []), run = part(html, 'run'), blocks = notesOf(d, sayOf);
    assert.equal(count(run, '<div class="r-row">'), blocks.length, `${d.id}: a row a slide`);
    assert.equal(count(run, '<p class="r-ask">'), ASKED[d.id]!.length, `${d.id}: Ask on the picked slides only`);
    for (const b of blocks) {
      if (b.say) assert.ok(run.includes(`<p class="r-say">${esc(b.say)}</p>`), `${d.id}/${b.parts[0]!.id}: its say line`);
      if (b.do.length) assert.ok(run.includes(esc(b.do.join('. '))), `${d.id}/${b.parts[0]!.id}: its Do line`);
    }
    assert.equal(count(run, '<p class="r-sec">'), count(run, '<div class="r-row"><p class="r-sec">'), `${d.id}: every heading opens its row`);
  }
});

test('the full notes ask the picked questions under their slides and gather every other one, once, under "Questions you may get"', async () => {
  for (const d of await all()) {
    // (the quick check after it may ask a slide's question again: it is the talk's own closing test, not the slide's)
    const page = part(handoutHTML(d, []), 'full'), full = page.slice(0, page.indexOf('<section class="check"><p class="lbl">To close')), blocks = notesOf(d);
    const later = full.slice(full.indexOf('<section class="check later">'));
    assert.ok(full.includes(`<h2>${NOTE_WORDS.later}</h2>`), d.id);
    for (const b of blocks) for (const [q] of b.asks) {
      assert.equal(count(full, `<p class="q">${esc(q)}</p>`), 1, `${d.id}/${b.parts[0]!.id}: its question prints once`);
      assert.equal(later.includes(`<p class="q">${esc(q)}</p>`), !b.asked, `${d.id}/${b.parts[0]!.id}: ${b.asked ? 'asked under its slide' : 'kept for after the talk'}`);
    }
  }
});

test('the Do line names every press a slide takes beyond one Next: its case or question card, its buttons, slider, hold button, extra views, time-lapse and procedure', async () => {
  let n = 0;
  for (const d of await all()) for (const s of d.slides) {
    const line = doOf(d, s).join(' · ');
    const want: string[] = [];
    if (s.vignette) want.push('Case card first');
    else if (s.question) want.push('Question card first');
    for (const o of s.controls?.compare?.opts ?? []) want.push(o.label);
    if (s.controls?.whatIf) want.push(`Slider: ${s.controls.whatIf.label}`);
    if (s.controls?.strain) want.push(`Hold: ${s.controls.strain.label}`);
    if (s.beats?.length) want.push('turn');
    if (s.lapse?.plays) want.push('time-lapse plays by itself');
    for (const w of want) { n++; assert.ok(line.includes(w), `${d.id}/${s.id}: "${w}" in "${line}"`); }
    if (!want.length && !/procedure/.test(line)) assert.equal(line, '', `${d.id}/${s.id}: one Next is all it takes, so no Do line`);
  }
  assert.ok(n >= 250, `the walk is not vacuous (${n} presses)`);
  // (a procedure slide names its steps, one Next a step)
  const shunts = (await loadBuiltin('shunts'))!, play = shunts.slides.find((s) => s.id === 'play')!;
  assert.match(doOf(shunts, play).join(' '), /procedure/i);
});

test('the Presenter view reads the same notes model as the paper, with the paper\'s labels', async () => {
  for (const d of await all()) {
    const views = viewsOf(d, sayOf), blocks = notesOf(d, sayOf);
    assert.equal(views.length, stopsOf(d).length, `${d.id}: a view a stop`);
    d.slides.forEach((s, i) => {
      const b = blocks.findLast((x) => x.at <= i)!, v = views[i + 1]!;
      assert.equal(v.say, b.say, `${d.id}/${s.id}: say`);
      assert.equal(v.do, b.do.join(' · '), `${d.id}/${s.id}: Do`);
      assert.equal(v.notes, b.background.join('\n\n'), `${d.id}/${s.id}: background`);
      assert.equal(v.askLabel, b.asked ? NOTE_WORDS.ask : NOTE_WORDS.later, `${d.id}/${s.id}: the question's label`);
    });
  }
  assert.doesNotMatch(readFileSync('src/ui/deck/presenter-window.ts', 'utf8'), /Discussion question/, 'one word for it: "Ask the room"');
});

test('HVPG slide 9 asks about another patient, on purpose (owner, 1 Dec, Q4 A): its case is a chronic portal vein thrombus', async () => {
  const d = (await loadBuiltin('hvpg'))!;
  assert.match(d.slides.find((s) => s.id === 'ppg')!.ask![0], /^Another patient has varices, a normal HVPG and a patent portal vein\./);
});
