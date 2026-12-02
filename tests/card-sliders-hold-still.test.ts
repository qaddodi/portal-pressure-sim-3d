// A slider never moves under the pointer while it is dragged (Mohammad, 2 Dec 2026: "when I move sliders new sentences pop up and the card changes in size and the sliders get out of my
// hand/mouse view"). The rule (action/card-order.ts): a card grows on one side, so nothing that can change height may stand between a control and the edge the card is fixed to. A side card is
// fixed at its top and grows down; a phone's sheet is fixed at its foot and grows up. The only part of a card whose height follows the state is its notes (every sentence after the first of an
// about verb), so the notes are laid on the growing side of the controls. Held here for every card, both layouts, and the first-sentence claim the rule rests on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cardFor, type Card } from '../src/ui/action/cards.ts';
import { snapOf } from '../src/ui/action/snap.ts';
import type { Env } from '../src/ui/action/read.ts';
import { aboutLead, aboutNotes, blockOrder, blocksThatMoveSliders, hasSlider, layoutOf, variableBlocks } from '../src/ui/action/card-order.ts';
import { frameByIds } from './frame-by-id.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type J = any;
const fx: J = JSON.parse(readFileSync('tests/fixtures/actions-2d.json', 'utf8'));
const read = (f: string) => readFileSync(f, 'utf8');
const CARDS: Card[] = (fx.cards as J[]).filter((c) => !c.none).map((c) => cardFor(c.sel)).filter((c): c is Card => !!c);
const SLIDER_CARDS = CARDS.filter(hasSlider);
const envOf = (id: string): Env => {
  const r = fx.patients[id], fr = frameByIds(r.frame, r.fresh);
  const f = { ...fr, P: Float32Array.from(fr.P), Pf: Float32Array.from(fr.Pf), Q: Float32Array.from(fr.Q), Qf: Float32Array.from(fr.Qf), D: Float32Array.from(fr.D) };
  return { f, p: r.params, ref: frameByIds(r.healthy, { P: r.fresh.hP, Pf: r.fresh.hP, Q: r.fresh.hQ, Qf: r.fresh.hQ, D: r.fresh.D }) } as Env;
};

test('the catalogue has cards with sliders, and the state notes are the part whose height follows the state', () => {
  assert.ok(SLIDER_CARDS.length >= 20, 'vessel, organ and lobule cards with sliders');
  const sin = cardFor({ type: 'lobule', part: 'sin' })!;
  assert.ok(hasSlider(sin) && variableBlocks(sin).has('notes'), 'the sinusoid card (the one in the capture) has a slider and notes');
});

test('on every card with a slider, nothing that changes height with the state stands between the slider and the edge the card is fixed to (side card and sheet)', () => {
  for (const card of SLIDER_CARDS) for (const bottom of [false, true]) {
    assert.deepEqual(blocksThatMoveSliders(card, bottom), [], `${card.key}: ${bottom ? 'a sheet, fixed at its foot' : 'a side card, fixed at its top'}`);
  }
});

test('the notes are after the controls on a side card and before them on a sheet; the other blocks keep their places', () => {
  const side = blockOrder(false), sheet = blockOrder(true);
  assert.ok(side.indexOf('notes') > side.indexOf('ctl'), 'under the controls on a side card (it grows down)');
  assert.ok(sheet.indexOf('notes') < sheet.indexOf('ctl'), 'over the controls on a sheet (it grows up)');
  assert.deepEqual([...side].sort(), [...sheet].sort(), 'the same parts in both');
  for (const o of [side, sheet]) assert.deepEqual(o.filter((b) => b !== 'notes'), ['head', 'value', 'read', 'lead', 'panel', 'ctl', 'act'].filter((b) => o.includes(b as never)), 'the rest keep their order');
  // the order the old card drew (notes over the controls on a side card) is what moved the slider: it is caught
  const old = ['head', 'value', 'read', 'lead', 'notes', 'panel', 'ctl', 'act'] as const;
  assert.ok(old.indexOf('notes') < old.indexOf('ctl'));
});

test('a card\'s first sentence is the same in every state: only the notes after it come and go', () => {
  let notesSeen = 0, states = 0;
  for (const id of fx.presets as string[]) {
    const e = envOf(id);
    for (const card of CARDS) {
      const s = snapOf(card, e);
      card.verbs.forEach((v, i) => {
        if (v.type !== 'about') return;
        const lines = s.verbs[i]!.lines!;
        assert.deepEqual(aboutLead(lines), aboutLead(v.text(envOf('healthy'))), `${id} ${card.key}: the first sentence`);
        assert.equal(aboutLead(lines).length, 1, `${card.key} has a first sentence`);
        notesSeen += aboutNotes(lines).length; states++;
      });
    }
  }
  assert.ok(states > 0 && notesSeen > 0, 'some state in the six patients prints a note (the test is not vacuous)');
});

test('no control row of a card with a slider comes and goes (a slider below a toggle that appears would move)', () => {
  for (const card of SLIDER_CARDS) for (const v of card.verbs) if (v.type === 'slider' || v.type === 'toggle' || v.type === 'meter' || v.type === 'seg') assert.equal(v.showIf, undefined, `${card.key} ${v.id}`);
});

test('across the six patients, what stands between a slider and the card\'s fixed edge is the same parts, every time, in both layouts (the card lays itself out by layoutOf)', () => {
  let notesBetweenSeen = 0, notesOnGrowingSide = 0;
  for (const card of SLIDER_CARDS) for (const bottom of [false, true]) {
    const sigs = new Set<string>();
    for (const id of fx.presets as string[]) {
      const placed = layoutOf(card, snapOf(card, envOf(id)).verbs, bottom);
      assert.deepEqual(placed.map((p) => p.block), [...blockOrder(bottom)], `${card.key}: the card is drawn in the layout's order`);
      const at = placed.findIndex((p) => p.block === 'ctl');
      const between = bottom ? placed.slice(at + 1) : placed.slice(0, at);   // (a sheet is fixed at its foot, a side card at its top)
      const growing = bottom ? placed.slice(0, at) : placed.slice(at + 1);
      sigs.add(JSON.stringify(between.map((p) => [p.block, p.verbs.length, p.notes.length])));
      notesBetweenSeen += between.reduce((n, p) => n + p.notes.length, 0);
      notesOnGrowingSide += growing.reduce((n, p) => n + p.notes.length, 0);
    }
    assert.equal(sigs.size, 1, `${card.key} (${bottom ? 'sheet' : 'side card'}): the slider's side of the card changes with the patient`);
  }
  assert.equal(notesBetweenSeen, 0, 'no note ever stands between a slider and the fixed edge');
  assert.ok(notesOnGrowingSide > 0, 'notes do print for some patient, on the growing side (not vacuous)');
});
