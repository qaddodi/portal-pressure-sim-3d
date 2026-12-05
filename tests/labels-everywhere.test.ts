// The general rules for what the figure writes on itself, swept over EVERY slide of EVERY deck on a phone (390 x 844) and a Mac (1440 x 900), with the real camera, the real card plan and the real solver (no browser).
// Capture 3531bdfa F-D3 / F-D4 / A-D10 / A-D11: names stood on vessels, and one figure said "mmHg" on some readings and not on others.
//  1. Label boxes are pairwise disjoint, inside the view and off every card.
//  2. A name nobody asked for never stands on a vessel; a name the slide asked for (named, shown) stands clear of every vessel where a clear spot exists (strict pass first, solver.ts `pass`): the few that
//     cannot are counted and the count may only go down. Organ names are drawn on their organ (approved placement, docs/approved/anatomy-placement.md): their count is a ratchet, not a rule, until Mohammad rules.
//  3. Units are consistent per figure: every reading label of a figure says its unit or none does (unit-rule.ts), for a pressure (mmHg) and a flow (L/min) unit.
//  4. A label more than 24 px from the point it names has a leader.
//  5. No leader crosses another leader, another label's box, or a vessel (past the 8 px that leave its own).
// Not covered (needs the live engine frame or a browser): collaterals and shunts the slide draws, the catheter, the needle, the scope's shaft and the web or band marks (the scope's settled body is a solver blocker at run time, probe-claims.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadDecks, slideFigure, lensUnit, SCREENS, type ScreenName } from './helpers-slide-labels.ts';
import { keyStates, keyUnit, KEY_UNIT } from '../src/scene/labels/unit-rule.ts';
import { legendFor } from '../src/scene/lenses/legend.ts';
import { keyModel, KEY_LENSES } from '../src/scene/labels/key.ts';
import { onLine } from '../src/scene/labels/solver.ts';
import { hits, segsCross, crosses, nearestOn } from '../src/scene/labels/geometry.ts';
import { budgets } from './budgets.ts';

const decks = await loadDecks();
const isOrgan = (id: string) => id.startsWith('organ:');
/** Budgets (the count today; they only go down). */
// 61 since 4 Dec: Outflow 6 is framed as the route to its stations (overlay/frames.ts), so the six names its phone frame hid stand now, and its middle hepatic vein's name meets a vein there.
const ASKED_ON_VESSEL_MAX = budgets(import.meta.url).ASKED_ON_VESSEL_MAX;
/** Organ names on a vessel line, per slide figure judged (28 Nov: 626 over 898; the budget is a rate because a deck that splits a paged slide into two adds figures, not worse placement). It only goes down. */
// 3 Dec: an organ's name may take a small nudge along its own organ off each of its places (solver REGION_NUDGES) before it lies on a line: 621 to 185 over 834 figures.
// 4 Dec: a figure the stop before drew to the pixel (a split part, a beat that moves nothing) counts its organ names once: 186 to 87 over 836 (the split of Tips candidacy's heart slide had
// repeated the one stomach name on a line, 185 to 186, with no placement changed).
// 4 Dec (capture 94f3447 item 10): the heart's name no longer steps beside the heart past another organ (it stood past the esophagus and named it, 212 figures on the target iPhones); where every
// other spot beside it is taken it stays on the heart as the pick says, on its veins: 33 to 41 here, all on this 390 px phone (tests/heart-name-beside.test.ts counts the target iPhones).
// (33 / 836 before:)   // 30 / 836 until 4 Dec (bug hunt M6), when two phone frames took in the station their key reads (Outflow 6 the right atrium, Variceal bleed 7 the portal vein, both
// had stood under a card): their stomach and bowel names now meet a line there. 87 / 836 until 4 Dec, when the heart's name stepped beside the heart off its veins (his pick "Step beside
// the heart"); 185 / 834 counting repeats; 602 / 846 before; 630 / 898 until the 2 Dec review retired two talks and six slides (tests/retired-2d.ts): the count fell 632 to 602, the
// figures 902 to 846, and the slides that left had fewer names on a line than most. 626 until the camera pass a24ec7f7 (1 Dec: ten core slides framed on their subject) moved varices#1 and
// stiffness#15 phone figures so 5 organ names meet a line and carvedilol#5 stopped meeting one: net +4
// 5 Dec: 116 / 836 since 22e12b4a6 (capture review S4, his pick "frame the slide's organ"): a phone's whole figure is framed on the torso organs and drawn about 1.35 times larger, so more of the
// organs' names meet a vessel line (all on this 390 px phone). Counted by the sweep; a question for Mohammad whether they should give way.
// 5 Dec (his pick on the phone organ-name pictures): an organ's name nobody asked for gives way to a vessel line like every other such name (solver `offVessels`, no longer waived for a region):
// it takes a clear spot on its organ, the heart's steps beside it, or it hides. 116 to 0 here (and 126 to 0 on the iPhone 18 Pro and Pro Max); the bowel's name hides on most 390 px torso frames.
const ORGAN_ON_VESSEL_PER_SLIDE = budgets(import.meta.url).ORGAN_ON_VESSEL_PER_SLIDE;

interface Sweep { slides: number; labels: number; twice: string[]; nowhere: string[]; problems: string[]; askedOn: string[]; organOn: number; unasked: string[]; mixed: string[]; noLeader: string[] }

function sweep(unit?: string): Sweep {
  const r: Sweep = { slides: 0, labels: 0, twice: [], nowhere: [], problems: [], askedOn: [], organOn: 0, unasked: [], mixed: [], noLeader: [] };
  const seen = new Map<string, string>();
  for (const [id, stops] of decks) {
    for (let i = 0; i < stops.length; i++) {
      for (const sc of Object.keys(SCREENS) as ScreenName[]) {
        const f = slideFigure(id, stops, i, sc, unit ? { unit } : {});
        if (!f || f.panel) continue;
        f.settle(800);
        r.slides++;
        const at = `${id}#${i} ${sc}`;
        const out = f.ctl.out.filter((d) => (d.kind === 'station') && !d.ghost && d.alpha > 0.5);
        const boxes = out.map((d) => ({ d, b: { x0: d.x, y0: d.y, x1: d.x + d.w, y1: d.y + d.h } }));
        // (a figure the stop before already drew to the pixel on this screen, as a split part repeats its slide's figure, is the same placement: its organ names are counted once. The signature is the organ names' own places: a station label the next slide adds (4 Dec, key stations named) leaves them where they stood and counted them again)
        const sig = `${f.lines.length}|${out.filter((d) => isOrgan(d.id)).map((d) => `${d.id}@${Math.round(d.x)},${Math.round(d.y)}`).join(';')}`, again = seen.get(`${id} ${sc}`) === sig;
        seen.set(`${id} ${sc}`, sig);
        let withUnit = 0, bare = 0;
        const shown = f.shown;
        for (const { d, b } of boxes) {
          r.labels++;
          if (b.x0 < f.view.x0 - 0.01 || b.y0 < f.view.y0 - 0.01 || b.x1 > f.view.x1 + 0.01 || b.y1 > f.view.y1 + 0.01) r.problems.push(`${at} ${d.id} leaves the view`);
          for (const c of f.blockers) if (hits(b, c)) r.problems.push(`${at} ${d.id} stands under a card`);
          const onN = f.lines.filter((l) => onLine(l, b, 0)).length;
          if (onN > 0) {
            // (an organ's name the slide did not ask for gives way like any name nobody asked for: it moves to a clear spot on its organ, steps beside the heart, or hides; one the slide asked for keeps the ratchet)
            if (isOrgan(d.id) && !f.named.has(d.id) && !shown.has(d.id)) r.unasked.push(`${at} ${d.id}`);
            else if (isOrgan(d.id)) { if (!again) r.organOn++; }
            else if (d.id === 'HA') { /* the hepatic artery keeps the old rule (its name alone) */ } else if (f.named.has(d.id) || shown.has(d.id)) r.askedOn.push(`${at} ${d.id}`);
            else r.unasked.push(`${at} ${d.id}`);
          }
          if (!isOrgan(d.id) && d.anchor) {
            const g = Math.hypot(Math.max(b.x0 - d.anchor.x, 0, d.anchor.x - b.x1), Math.max(b.y0 - d.anchor.y, 0, d.anchor.y - b.y1));
            // (the 24 px counts from the edge of the vessel the point stands on: its drawn half width is part of the way from its middle, and a label touching a wide cava on a big Mac figure stands 28 px from the
            //  dot with no leader to draw: the solver's own rule, solver.ts LEAD_ON, counts the gap from the vessel's edge. Wide-room figures since his pick 4 Dec "Figure fills the free room".)
            const half = d.vw ?? 0;
            if (g - half > 24 && !d.dot) r.noLeader.push(`${at} ${d.id} ${Math.round(g)} px (a vessel ${Math.round(half)} px wide to each side)`);
          }
          if (!isOrgan(d.id) && d.value) {
            if (d.unit) withUnit++; else bare++;
            if (d.unit && keyStates(f.key, d.unit)) r.twice.push(`${at} ${d.id} says "${d.unit}" and the ${f.key} key says it too`);
            if (!d.unit && !unit && !keyStates(f.key, lensUnit(f.key))) r.nowhere.push(`${at} ${d.id} is bare and the ${f.key ?? 'no'} key says no ${lensUnit(f.key)}`);
          }
        }
        for (let a = 0; a < boxes.length; a++) for (let c = a + 1; c < boxes.length; c++) if (hits(boxes[a]!.b, boxes[c]!.b)) r.problems.push(`${at} ${boxes[a]!.d.id} overlaps ${boxes[c]!.d.id}`);
        if (withUnit && bare) r.mixed.push(`${at}: ${withUnit} with a unit, ${bare} bare`);
      }
    }
  }
  return r;
}

const mm = sweep('mmHg');

test('every slide, phone and Mac: label boxes are pairwise disjoint, in the view and off every card', () => {
  assert.ok(mm.slides > 600, `${mm.slides} slide figures judged`);
  assert.ok(mm.labels > 3000, `${mm.labels} labels judged`);
  assert.deepEqual(mm.problems, []);
});

test('a name nobody asked for never stands on a vessel; the slide\'s own names stand clear where a clear spot exists (the count only goes down)', () => {
  assert.deepEqual(mm.unasked, []);
  assert.ok(mm.askedOn.length <= ASKED_ON_VESSEL_MAX, `${mm.askedOn.length} asked names on a vessel (budget ${ASKED_ON_VESSEL_MAX}): ${mm.askedOn.slice(0, 12).join('; ')}`);
});

test('organ names on a vessel line: the count of the approved placement may only go down (a question for Mohammad whether they give way)', () => {
  const budget = Math.floor(ORGAN_ON_VESSEL_PER_SLIDE * mm.slides + 1e-6);
  assert.ok(mm.organOn <= budget, `${mm.organOn} organ names on a vessel line over ${mm.slides} slide figures (budget ${budget}: ${ORGAN_ON_VESSEL_PER_SLIDE.toFixed(4)} a figure)`);
});

test('on the target iPhones (18 Pro and Pro Max) too, an organ\'s name nobody asked for never stands on a vessel line', () => {
  const bad: string[] = [];
  for (const [id, stops] of decks) for (let i = 0; i < stops.length; i++) for (const sc of ['pro', 'max'] as const) {
    const f = slideFigure(id, stops, i, sc, { unit: 'mmHg' });
    if (!f || f.panel) continue;
    f.settle(800);
    for (const d of f.ctl.out) {
      if (d.kind !== 'station' || d.ghost || d.alpha <= 0.5 || !isOrgan(d.id) || f.named.has(d.id) || f.shown.has(d.id)) continue;
      const b = { x0: d.x, y0: d.y, x1: d.x + d.w, y1: d.y + d.h };
      if (f.lines.some((l) => onLine(l, b, 0))) bad.push(`${id}#${i} ${sc} ${d.id}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('units are consistent per figure: every reading label says its unit or none does (mmHg and L/min)', () => {
  assert.deepEqual(mm.mixed, []);
  assert.deepEqual(sweep('L/min').mixed, []);
});

test('the unit is said once (owner W19): by the lens key where it counts in the unit, by the labels where it does not, on every slide, never by both and never by neither', () => {
  const own = sweep();
  assert.ok(own.labels > 1500, `${own.labels} labels judged`);
  assert.deepEqual(own.twice, []);
  assert.deepEqual(own.nowhere, []);
  assert.deepEqual(own.mixed, []);
  // the key's unit is the legend's own (the table the label rule reads and the legend the top bar draws never disagree)
  for (const [lens, unit] of Object.entries(KEY_UNIT)) {
    const cap = legendFor(lens as never, 'light').caption?.[1];
    assert.ok(cap && (lens === 'velocity' ? true : cap === unit), `${lens}: the legend's caption unit "${cap}" is the key's "${unit}"`);
    // (Congestion counts from a reference: its key says "mmHg above healthy", the labels' mmHg with what it counts from; Mohammad's words, 2 Dec)
    const said = keyModel(lens, 'light')!.unit;
    assert.ok(said === unit || (lens === 'heat' && said === `${unit} above healthy`), `${lens}: the key names its unit (${said})`);
  }
  // (a key that names no unit the labels count in says none, or a word that is not a unit at all: Velocity's "vs normal", whose labels keep their cm/s)
  for (const lens of KEY_LENSES) if (!(lens in KEY_UNIT)) assert.ok([null, 'vs normal'].includes(keyModel(lens, 'light')!.unit), `${lens}: a key that counts in no unit names none`);
  assert.equal(keyUnit(null), null);
});

test('a label more than 24 px from the point it names has a leader, on every slide', () => {
  assert.deepEqual(mm.noLeader, []);
});

test('the velocity key names the colour most vessels wear: Slow, Normal, Fast, in every look (F-D10)', async () => {
  const { legendFor } = await import('../src/scene/lenses/legend.ts');
  const { LOOK_IDS } = await import('../src/looks/looks.ts');
  for (const look of LOOK_IDS) {
    const g = legendFor('velocity', look, 'healthy');
    assert.deepEqual(g.bar!.nums.map((n) => [n.at, n.text]), [[0, 'Slow'], [50, 'Normal'], [100, 'Fast']], look);
  }
});

test('no leader crosses another leader, another label, or a vessel, on any slide (D-D9: the 27.2 leaders)', () => {
  let leaders = 0;
  const bad: string[] = [];
  for (const [id, stops] of decks) {
    for (let i = 0; i < stops.length; i++) {
      for (const sc of Object.keys(SCREENS) as ScreenName[]) {
        const f = slideFigure(id, stops, i, sc);
        if (!f || f.panel) continue;
        f.settle(800);
        const out = f.ctl.out.filter((d) => d.kind === 'station' && !d.ghost && d.dot && d.anchor && !isOrgan(d.id));
        const segs = out.map((d) => {
          const b = { x0: d.x, y0: d.y, x1: d.x + d.w, y1: d.y + d.h }, [px, py] = nearestOn(b, d.anchor!.x, d.anchor!.y);
          return { d, b, s: [d.anchor!.x, d.anchor!.y, px, py] as [number, number, number, number] };
        });
        segs.forEach((a, n) => {
          leaders++;
          const at = `${id}#${i} ${sc} ${a.d.id}`;
          segs.forEach((c, m) => {
            if (m === n) return;
            if (m > n && segsCross(a.s, c.s)) bad.push(`${at} crosses the leader of ${c.d.id}`);
            if (crosses(a.s[0], a.s[1], a.s[2], a.s[3], c.b)) bad.push(`${at} runs through ${c.d.id}`);
          });
          const len = Math.hypot(a.s[2] - a.s[0], a.s[3] - a.s[1]);
          if (len > 20) {
            const k = 8 / len, from: [number, number, number, number] = [a.s[0] + (a.s[2] - a.s[0]) * k, a.s[1] + (a.s[3] - a.s[1]) * k, a.s[2], a.s[3]];
            if (f.lines.some((v) => segsCross(from, [v[0], v[1], v[2], v[3]]))) bad.push(`${at} crosses a vessel`);
          }
        });
      }
    }
  }
  assert.ok(leaders > 55, `${leaders} leaders judged`);   // (60 since 5 Dec: with the organ names off the lines one station's name stands at its vessel, no leader)
  assert.deepEqual(bad, []);
});
