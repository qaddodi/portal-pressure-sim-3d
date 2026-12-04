// Capture 94f3447 item 7 (4 Dec 2026, Meso-Rex 10 on the Mac and iPhone): under "Rex" the figure still named the distal splenorenal shunt, its words pointing at a dot in empty space, and
// the bypass the button opened had no name. The cause: the figure's marks were the slide's own whatever button was pressed (figure-link.ts read figurePlan(copied)). The same held on Budd-Chiari
// and TIPS complete ("TIPS" named the DIPS), and on the Landmark trials and TIPS candidacy buttons whose patient has no stent ("Covered stent" at nothing).
// This presses every compare button of every talk (by its parameters, against the baked states), and checks the figure's marks under the button's state: none names a
// shunt the button closed, and every shunt it opened is named (a TIPS or DIPS by its own stent label).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EDGES, deviceInPlace, isCoveredStent } from '../src/engine/hales/portal/topology.js';
import { PRESETS, defaultParams, deepMerge } from '../src/engine/hales/portal/scenario.js';
import { controlsOf, type CompareOpt } from '../src/decks/controls.ts';
import { marksFollow, shuntsMoved } from '../src/decks/hp/variant-marks.ts';
import { figurePlan } from '../src/ui/deck/figure-plan.ts';
import { allCopiedDecks } from '../src/ui/charts/baked/make.ts';
import { bakedById, trustBaked } from '../src/ui/charts/baked/store.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';
import { ensureChartsBaked } from './baked-decks.ts';
ensureChartsBaked();

type P = Record<string, unknown>;
const decks = await allCopiedDecks();
const shunt = (id: string) => (EDGES as readonly { id: string; kind: string }[]).find((e) => e.id === id && e.kind === 'shunt');

test('marksFollow: a button that closes the marked shunt and opens another names the one it opened; the slide\'s own state keeps its marks', () => {
  const slide = { mark: { edges: ['S_DSR'], label: 'Distal splenorenal shunt (DSRS)', kind: 'treat' } };
  const own = { dsrs: true }, rex = { dsrs: false, rex: true };
  assert.equal(marksFollow(slide, own, own), slide);
  assert.deepEqual(marksFollow(slide, own, rex), { marks: [{ edges: ['REX'], label: 'Meso-Rex bypass', kind: 'treat' }] });
  assert.equal(marksFollow(slide, own, null), slide, 'until the state is in, the slide\'s own');
});

// (the state a button puts the model in, as variant-state.ts asks the engine for it, by its parameters alone: what the shunts need. A parameter button patches the slide's own; a patient
// button is its preset with its patch; a time-point button is that slide's own state. The slides' own are the baked states.)
function pressed(o: CompareOpt, own: P, slideAt: (id: string) => P | null): P | null {
  if (o.preset) { const pr = (PRESETS as { id: string; apply(p: P): P }[]).find((x) => x.id === o.preset); return pr ? deepMerge(pr.apply(defaultParams() as P), o.params ?? {}) as P : null; }
  if (o.slide) return slideAt(o.slide);
  return o.params ? deepMerge(own, o.params) as P : null;
}

test('every compare button of every talk: the figure\'s marks name the shunts the button\'s state has, never one it closed', () => {
  let n = 0, moved = 0;
  const bad: string[] = [];
  for (const d of decks) {
    if (!trustBaked(d)) continue;
    const b = bakedById(d.id)!, slides = d.slides as CopiedSlide[];
    const slideAt = (id: string): P | null => (b.states[slides.findIndex((x) => x.id === id)]?.params as P | undefined) ?? null;
    slides.forEach((s, i) => {
      const opts = ((controlsOf(s)?.compare?.opts ?? []) as CompareOpt[]).filter((o) => !o.own && (o.how === 'params' || o.how === 'state'));
      const ownP = b.states[i]?.params as P | undefined;
      if (!opts.length || !ownP) return;
      for (const o of opts) {
        const now = pressed(o, ownP, slideAt);
        if (!now) continue;
        n++;
        const [closed, opened] = shuntsMoved(ownP, now);
        if (closed.length || opened.length) moved++;
        const marks = figurePlan(marksFollow(s, ownP, now)).marks, named = new Set(marks.flatMap((m) => m.edges));
        const at = `${d.id}/${s.id} "${o.label}"`;
        for (const m of marks) for (const e of m.edges) {
          const E = shunt(e);
          if (E && closed.some((x) => x.id === e) && !deviceInPlace(E, now)) bad.push(`${at}: "${m.label}" names ${e}, which the button closed`);
        }
        for (const e of opened) if (!named.has(e.id) && !isCoveredStent(e)) bad.push(`${at}: the ${e.id} it opened has no name`);
      }
    });
  }
  console.log(`${n} buttons pressed, ${moved} open or close a shunt`);
  assert.ok(n >= 50 && moved >= 4, `${n} pressed, ${moved} move a shunt (Meso-Rex 10 "Rex", Budd-Chiari and TIPS complete "TIPS" at least)`);
  assert.deepEqual(bad, []);
});
