// new-feature: docs/approved/earlier-reading.md
// Every comparison of every talk keeps its reference's colors and framing, or says why in overlay/comparisons.ts COMPARISON_MOVES.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import { planSlide } from '../src/decks/hp/plan.ts';
import { COMPARISON_HOLDS, COMPARISON_MOVES } from '../src/decks/overlay/comparisons.ts';
import { effectiveDistance } from '../src/scene/camera/room.ts';
import { loadDecks, slideFigure } from './helpers-slide-labels.ts';
import { onLine } from '../src/scene/labels/solver.ts';
import type { Shot } from '../src/scene/camera/shots.ts';

const talks = await Promise.all(SOURCE_IDS.map(async (id) => [id, await loadSource(id)] as const));
const ROOMS = [{ w: 402, h: 874, room: { w: 402, h: 330 } }, { w: 1440, h: 900, room: { w: 820, h: 800 } }];
/** Whether two shots draw the figure at one size, one turn and one place on a phone and a Mac (within 3 % and 0.03 of a scene unit). */
const sameFrame = (a: Shot, b: Shot): boolean => Math.abs(a.yaw - b.yaw) < 1e-6 && Math.abs(a.pitch - b.pitch) < 1e-6 && a.target.every((v, i) => Math.abs(v - b.target[i]!) < 0.03)
  && ROOMS.every((r) => { const d = effectiveDistance(a, r.room, r.h, r.w), e = effectiveDistance(b, r.room, r.h, r.w); return Math.abs(d - e) / d < 0.03; });

interface Pair { at: string; lens: boolean; cam: boolean }
const pairs: Pair[] = [];
for (const [id, deck] of talks) deck.slides.forEach((s, i) => {
  if (!s.delta || s.visual) return;
  const j = s.delta === true ? i - 1 : deck.slides.findIndex((x) => x.id === s.delta), ref = deck.slides[j];
  assert.ok(ref, `${id}/${s.id} compares with a slide of its talk`);
  const a = planSlide(id, ref!, j).scene, b = planSlide(id, s, i).scene;
  if (a.view !== 'body' || b.view !== 'body') return;   // (another scale, the lobule or the Circuit, is another figure)
  pairs.push({ at: `${id}/${s.id}`, lens: a.lens === b.lens, cam: sameFrame(a.shot, b.shot) });
});

test('every comparison keeps the colors and the framing of the slide it compares with, or says why not', () => {
  assert.ok(pairs.length > 120, `the sweep covered the talks (${pairs.length})`);
  for (const what of ['lens', 'cam'] as const) {
    const moved = pairs.filter((p) => !p[what]).map((p) => p.at).sort(), said = Object.entries(COMPARISON_MOVES).filter(([, m]) => m[what]).map(([k]) => k).sort();
    assert.deepEqual(moved, said, what === 'lens' ? 'the colors' : 'the framing');
  }
});

test('every held slide is a slide of its talk', () => {
  for (const k of Object.keys(COMPARISON_HOLDS)) { const [d, s] = k.split('/'); assert.ok(talks.find(([id]) => id === d)?.[1].slides.some((x) => x.id === s), k); }
});

test('a figure that counts its change from an earlier slide counts from the slide its card does', () => {
  let n = 0;
  for (const [id, deck] of talks) for (const s of deck.slides) if (s.lens === 'since' && s.since) { n++; assert.equal(s.since, s.delta, `${id}/${s.id}`); }
  assert.ok(n >= 6, `the trial slides are judged (${n})`);
});

test('a label with both readings stands clear of every vessel, and a vessel named for the comparison alone never stands with one number', async () => {
  const bad: string[] = [];
  let both = 0;
  for (const [id, stops] of await loadDecks()) for (const sc of ['pro', 'max', 'mac'] as const) for (let i = 0; i < stops.length; i++) {
    const f = slideFigure(id, stops, i, sc, { was: '25.5' });
    if (!f || f.panel) continue;
    f.settle(800);
    for (const d of f.ctl.out) {
      if (d.kind !== 'station' || d.ghost || d.alpha < 0.5 || !d.value) continue;
      const box = { x0: d.x, y0: d.y, x1: d.x + d.w, y1: d.y + d.h }, says = d.word.endsWith('25.5 to');
      if (says) both++;
      if (says && f.lines.some((l) => onLine(l, box, 0))) bad.push(`${id}#${i} ${sc} ${d.id} on a vessel`);
      if (!says && !f.named.has(d.id) && !f.shown.has(d.id)) bad.push(`${id}#${i} ${sc} ${d.id} says one number`);
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(both > 400, `readings compared: ${both}`);
});
