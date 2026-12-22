// The curve cards' dot names, owner's pick B carried over from the treatment card (2 Dec 2026): each place on a curve named once, in a column one gap off
// its dot, slid up or down only to clear the lines and other words, with a straight leader to the dot; never a number and a key below while the names can
// stand clear. Every curve slide of every talk that names its dots, at every card width, in every look (dot-labels.ts sideLabels, curve/frame.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allCopiedDecks } from '../src/ui/charts/baked/make.ts';
import { bakedById, trustBaked } from '../src/ui/charts/baked/store.ts';
import { curveKey, goalOf } from '../src/ui/charts/curve/data.ts';
import { curveFrame } from '../src/ui/charts/curve/frame.ts';
import { LOOK_IDS } from '../src/looks/looks.ts';
import { ctxOf, judge } from './charts-helpers.ts';
import { ensureChartsBaked } from './baked-decks.ts';
ensureChartsBaked();

type Any = any;
const SIZES = [[300, 'phone-portrait'], [350, 'phone-portrait'], [370, 'desktop'], [532, 'desktop'], [790, 'tablet-portrait']] as const;
// The cards whose dots still carry numbers and a key at a width: no clean place for every name, even with the frame's last tries (curve/frame.ts
// LAST_TRIES, 4 Dec 2026), where no name may stand on a line and no leader may cross a curve. Only goes down: a card that names its dots at a width
// must leave this list (the last test checks). next-bleed, recompensation and cause-treated rose on 4 Dec because the engine's review fixes and the
// 1f9d207 re-pin moved their dots into crowds (bisected: e4a7953d7); Mohammad's pick, 4 Dec 1:51 AM: "Numbers and key there" (no clean spot, the key,
// never a leader across a curve). outflow 300 and 350 and ten-years left it.
const KEY_STILL: Record<string, number[]> = {
  // (6 Dec: ten-years crowds at 300 and 350 since engine cc0898f; next-bleed names its dots from 350 up; outflow names all of its own again on 5e8f83a with the
  //  triphasic hepatic vein: eleven widths down to eight)
  // (6 Dec, engine 76bb4e7, PR 45: the chest takes 15% of the belly's pressure, so every dot of these cards moved. The solver tried every column, side, over/under and
  //  free spot with leaders up to ten lines and found no clean place for next-bleed's first dot at any width, for outflow's at 300, nor for ten-years' at 370: each
  //  is rejected by a curve, another name or the nearest-dot rule, never one of those loosened. Their dots carry numbers and a key, Mohammad's 4 Dec pick.)
  // (7 Dec: next-bleed names its dots at 790 again, after the kidney and albumin re-pins moved its dots; the ratchet's last test caught it, so 790 is off the list, and recompensation, which names its dots at 300, 350 and 370 again, is off it altogether)
  // (7 Dec, engine c346474, the kidney reading the sinusoid-to-cava gradient: cause-treated names its dots at 300 and 350 again and is off it altogether; recompensation's
  //  dots moved back into the crowd it was in until this morning, at 300, 350 and 370 in the light look, so it carries numbers and a key there (Mohammad's
  //  4 Dec pick); ten-years' dots also crowd at 532 and 790. Fourteen widths, against nine: from the engine's numbers, not the placement.)
  // (7 Dec, engine 948064a, propranolol without a renal arm and the decompensated patient's albumin settled at 2.5: the dots moved again; ten-years names its
  //  dots at 532 and is off it there, and cause-treated's crowd at 300 in the light look, so it carries numbers and a key there (Mohammad's 4 Dec pick).)
  // (7 Dec, engine PR 61, the RA ramp: the decompensated dots moved again; ten-years names its dots at 790 and is off it there, and next-bleed's crowd at 790 in the
  //  light look, so it carries numbers and a key there (Mohammad's 4 Dec pick); cause-treated names its dots at 300 again and is off it. Thirteen widths.)
  'ten-years/relation': [300, 350, 370],
  // (11 Dec, carvedilol in the Recompensation case: its dots moved and the card names them at every width, so it is off the list altogether.)
  // (8 Dec, engine edd57d9, carvedilol and the renal arteries: next-bleed names its dots at 790 again and is off the list there, and outflow names its own at 300 and is off it altogether.)
  'next-bleed/relation': [300, 350, 370, 532, 790],
  // (11 Dec, the engine moves of 237965f and 8a06daa, the renal tone and the kidney readings: outflow's dots crowd at 300, 350 and 370 in the light look and next-bleed's at 790 again, so they carry numbers and a key there (Mohammad's 4 Dec pick).)
  'outflow/relation': [300, 350, 370],
  'recompensation/relation': [300],   // (21 Dec, engine 5b00bef and 7cfabd17: its dots crowd at 300 again, in every look; his 4 Dec pick, numbers and a key there)
};
const segDist = (g: readonly number[], x: number, y: number) => {
  const [ax, ay, bx, by] = g as [number, number, number, number], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0;
  return Math.hypot(ax + t * dx - x, ay + t * dy - y);
};
const hit = (a: readonly number[], b: readonly number[]) => a[0]! < b[2]! && a[2]! > b[0]! && a[1]! < b[3]! && a[3]! > b[1]!;

const decks = await allCopiedDecks();
const slides: { id: string; spec: Any }[] = [];
for (const d of decks) {
  if (!trustBaked(d)) continue;
  const b = bakedById(d.id)!;
  (d.slides as Any[]).forEach((s, i) => {
    const t = s.tool, id = `${d.id}/${s.id}`;
    if (t?.kind !== 'curve') return;
    const work = b.curves[curveKey(t, id)] as Any;
    if (!(work?.dd ?? []).some((x: Any) => x?.name)) return;
    const st = b.states[i] as Any, goal = st ? goalOf(t, work?.s ?? null, { fp: st.fp, params: st.params } as Any, null as Any) : null;
    slides.push({ id, spec: { tool: t, ser: work?.s ?? null, dots: work?.dd, goal, atX: goal?.x ?? null } });
  });
}

test('the talks have curve cards that name their dots (the walk below is not empty)', () => {
  // (nine since 286eba807, 11 Dec: the TIPS complete talk's curve slide went with its cut)
  assert.ok(slides.length >= 9, `${slides.length} curve slides name their dots`);
});

test('every curve card names each place once, in its column, clear of every other name and dot, inside the plot, at every width and look', () => {
  for (const look of LOOK_IDS) for (const [w, dev] of SIZES) for (const { id, spec } of slides) {
    const c = ctxOf(look, w, dev), at = `${id} ${look} ${w}`, f = c.type.sm, out = curveFrame(spec, c), n = out.names!;
    judge(out.frame, look);
    if (out.G.stepKey) { assert.ok(KEY_STILL[id]?.includes(w), `${at}: the dots carry numbers and a key, though no card at this width is allowed to`); continue; }
    assert.equal(n.placed.length, n.groups.length, `${at}: one name for each place`);
    const dots = n.groups.flatMap((g) => g.ms.map((m) => [m.x - m.r, m.y - m.r, m.x + m.r, m.y + m.r]));
    n.placed.forEach((p, i) => {
      const word = p.lines.map((l) => l.s).join(' ');
      for (const q of n.placed.slice(i + 1)) assert.ok(!hit(p.box, q.box), `${at}: "${word}" covers "${q.lines[0]!.s}"`);
      for (const d of dots) assert.ok(!hit(p.box, d), `${at}: "${word}" covers a dot`);
      assert.ok(p.box[0] >= out.G.L && p.box[2] <= out.G.R && p.box[1] >= out.G.T - 1.3 * f - 0.5 && p.box[3] <= out.G.B + 0.5, `${at}: "${word}" leaves the plot`);
      const g = n.groups[p.i]!;
      if (p.side === 'left' || p.side === 'right') {
        // (the name's edge is its column's: one gap or more off its dot, on the side it reads from)
        assert.ok(p.side === 'left' ? p.x <= g.x - g.r : p.x >= g.x + g.r, `${at}: "${word}" stands over its own dot`);
      }
      if (p.lead) {
        assert.ok(Math.abs(Math.hypot(p.lead[2] - g.x, p.lead[3] - g.y) - (g.r + 2)) < 0.5, `${at}: "${word}"'s leader does not end at its dot's rim`);
        assert.ok(Math.hypot(p.lead[2] - p.lead[0], p.lead[3] - p.lead[1]) <= 10 * f + 0.5, `${at}: "${word}"'s leader is longer than ten lines of type`);
        for (const q of n.placed) if (q !== p) assert.ok(!segCrossesBox(p.lead, q.box), `${at}: "${word}"'s leader runs through "${q.lines[0]!.s}"`);
        // (nor through another place's dot: it would read as naming that dot; UI review 4 Dec, B-20)
        n.groups.forEach((o: Any, k: number) => { if (k !== p.i) for (const m of o.ms) assert.ok(segDist(p.lead!, m.x, m.y) >= m.r + 1, `${at}: "${word}"'s leader runs through a dot`); });
      }
    });
  }
});

test('dots on one spot are named once, together, and a name is never written twice on one card', () => {
  for (const [w, dev] of SIZES) for (const { id, spec } of slides) {
    const out = curveFrame(spec, ctxOf('dark', w, dev)), n = out.names!;
    if (out.G.stepKey) continue;
    const words = n.placed.flatMap((p) => p.lines.map((l) => l.s).join(' ').split(' · '));
    assert.equal(new Set(words).size, words.length, `${id} ${w}: a name written twice (${words.join(' | ')})`);
    n.groups.forEach((g, i) => { if (g.ms.length > 1) assert.ok(n.placed[i]!.lines.map((l) => l.s).join(' ').includes(' · ') || n.placed[i]!.lines.length >= g.ms.length, `${id} ${w}: ${g.ms.map((m) => m.txt).join(', ')} share one spot but not one name`); });
  }
});

test('the cards still on numbers and a key need them (the list only goes down)', () => {
  for (const [id, ws] of Object.entries(KEY_STILL)) for (const w of ws) {
    const s = slides.find((x) => x.id === id);
    assert.ok(s, `${id} is no longer a curve card that names its dots: take it off KEY_STILL`);
    const dev = SIZES.find(([x]) => x === w)![1];
    assert.ok(curveFrame(s.spec, ctxOf('dark', w, dev)).G.stepKey, `${id} at ${w} now names its dots on the chart: take ${w} off KEY_STILL`);
  }
});

function segCrossesBox([x1, y1, x2, y2]: readonly number[], b: readonly number[]): boolean {
  const inside = (x: number, y: number) => x > b[0]! && x < b[2]! && y > b[1]! && y < b[3]!;
  if (inside(x1!, y1!) || inside(x2!, y2!)) return true;
  const cross = (a: number[], c: number[]) => {
    const o = (p: number[], q: number[], r: number[]) => Math.sign((q[0]! - p[0]!) * (r[1]! - p[1]!) - (q[1]! - p[1]!) * (r[0]! - p[0]!));
    return o(a.slice(0, 2), a.slice(2), c.slice(0, 2)) * o(a.slice(0, 2), a.slice(2), c.slice(2)) < 0 && o(c.slice(0, 2), c.slice(2), a.slice(0, 2)) * o(c.slice(0, 2), c.slice(2), a.slice(2)) < 0;
  };
  const s = [x1!, y1!, x2!, y2!];
  return [[b[0]!, b[1]!, b[2]!, b[1]!], [b[2]!, b[1]!, b[2]!, b[3]!], [b[2]!, b[3]!, b[0]!, b[3]!], [b[0]!, b[3]!, b[0]!, b[1]!]].some((e) => cross(s, e));
}
