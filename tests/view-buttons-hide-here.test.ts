// A card or menu action that goes to a view is not offered while that view is the current one (Mohammad, 2 Dec 2026, on the Sinusoid view's own card: "why is there a button for sinusoid.
// remove it"). The rule is one: a verb that opens a view says so (`opens`, cards.ts), the card's snapshot hides it where the figure already is (snap.ts opensHere), and every surface that draws a
// card (the card, the right-click menu) reads that snapshot. So it holds for every card, every view and every screen, and a view button added tomorrow gets the rule by saying `opens`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cardFor, type Act, type Card, type Verb } from '../src/ui/action/cards.ts';
import { snapOf, opensHere } from '../src/ui/action/snap.ts';
import type { Env } from '../src/ui/action/read.ts';
import { VIEWS, type ViewId } from '../src/ui/shell/views.ts';
import { groupsFor, flatRows } from '../src/ui/shell/context-menu/model.ts';
import { snapSources } from '../src/ui/action/use-snap.ts';
import { useShell } from '../src/ui/shell/store.ts';
import { frameByIds } from './frame-by-id.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type J = any;
const fx: J = JSON.parse(readFileSync('tests/fixtures/actions-2d.json', 'utf8'));
const SELS = (fx.cards as J[]).filter((c) => !c.none).map((c) => c.sel);
const CARDS: Card[] = SELS.map((s) => cardFor(s)).filter((c): c is Card => !!c);
const IDS = VIEWS.map((v) => v.id);

function env(id: string): Env {
  const r = fx.patients[id], fr = frameByIds(r.frame, r.fresh);
  const f = { ...fr, P: Float32Array.from(fr.P), Pf: Float32Array.from(fr.Pf), Q: Float32Array.from(fr.Q), Qf: Float32Array.from(fr.Qf), D: Float32Array.from(fr.D) };
  return { f, p: r.params, ref: frameByIds(r.healthy, { P: r.fresh.hP, Pf: r.fresh.hP, Q: r.fresh.hQ, Qf: r.fresh.hQ, D: r.fresh.D }) } as Env;
}
const E = env('healthy');

/** The feature a button asks for when pressed, by running it against a recording Act. */
function featuresOf(v: Verb): string[] {
  if (v.type !== 'button' && v.type !== 'link') return [];
  const got: string[] = [];
  const act: Act = { update() {}, select() {}, feature: (id) => { got.push(id); }, action() {} };
  try { v.run(act); } catch { /* (a verb that needs the live app is not a view button) */ }
  return got;
}

test('every button that goes to a view says so, and says the right one', () => {
  let n = 0;
  for (const card of CARDS) for (const v of card.verbs) {
    const views = featuresOf(v).filter((f) => f.startsWith('view:')).map((f) => f.slice(5));
    if (!views.length) { assert.equal((v as { opens?: string }).opens, undefined, `${card.key}: a button that opens no view does not claim one`); continue; }
    n++;
    assert.deepEqual([(v as { opens?: string }).opens], views, `${card.key} ${v.id}: opens names the view the button goes to`);
  }
  assert.ok(n >= 2, 'the catalogue has view buttons (the liver card\'s Lobule, the sinusoid card\'s Sinusoid)');
});

test('a view button is drawn on every view but the one it goes to, on every card', () => {
  for (const card of CARDS) for (const view of IDS) {
    const s = snapOf(card, { ...E, view });
    card.verbs.forEach((v, i) => {
      if (!v.opens) return;
      assert.equal(s.verbs[i]!.show, v.opens !== view, `${card.key} ${v.id} in the ${view} view`);
      assert.equal(opensHere(v, { ...E, view }), v.opens === view);
    });
  }
});

test('the Sinusoid view\'s own card has no Sinusoid button; the Lobule view\'s has; the liver card has no Lobule button in the Lobule view', () => {
  const sin = cardFor({ type: 'lobule', part: 'sin' })!, an = cardFor({ type: 'lobule', part: 'an' })!, liver = cardFor({ type: 'organ', id: 'liver' })!;
  const shown = (c: Card, view: ViewId, id: string) => { const i = c.verbs.findIndex((v) => v.id === id); assert.ok(i >= 0, `${c.key} has a ${id} button`); return snapOf(c, { ...E, view }).verbs[i]!.show; };
  for (const c of [sin, an]) { assert.equal(shown(c, 'sinusoid', 'sinusoid'), false, `${c.key} in the sinusoid`); assert.equal(shown(c, 'lobule', 'sinusoid'), true, `${c.key} in the lobule`); }
  assert.equal(shown(liver, 'lobule', 'lobule'), false);
  assert.equal(shown(liver, 'anatomic', 'lobule'), true);
  assert.equal(shown(liver, 'circuit', 'lobule'), true);
});

test('the right-click menu offers no step into the view it is in', () => {
  const sin = cardFor({ type: 'lobule', part: 'sin' })!;
  for (const view of IDS) {
    const s = snapOf(sin, { ...E, view });
    const verbs = new Set(sin.verbs.filter((v, i) => v.id && s.verbs[i]!.show).map((v) => v.id!));
    const rows = flatRows(groupsFor({ kind: 'lobule', view, verbs })).map((r) => r.id);
    if (view === 'sinusoid') assert.ok(!rows.includes('sinusoid') && !rows.includes('lobule'), 'the sinusoid menu has no Open the sinusoid');
    if (view === 'lobule') assert.ok(rows.includes('sinusoid'), 'the lobule menu steps into the sinusoid');
  }
});

test('the one live-snapshot hook (the card and the right-click menu both use it) re-reads the card when the figure goes to another view', () => {
  let n = 0;
  const off = snapSources(() => { n++; });
  const before = useShell.getState().view, to: ViewId = before === 'sinusoid' ? 'lobule' : 'sinusoid';
  useShell.setState({ view: to });
  assert.equal(n, 1, 'a view change re-reads the card');
  useShell.setState({ sheet: useShell.getState().sheet });
  assert.equal(n, 1, 'a change that is not the view does not');
  useShell.setState({ view: before });
  off();
  useShell.setState({ view: to });
  assert.equal(n, 2, 'and it stops when the card goes');
  useShell.setState({ view: before });
});
