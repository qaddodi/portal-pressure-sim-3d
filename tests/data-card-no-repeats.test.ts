// A slide's data card never says a number twice (Mohammad, 3 Dec 2026, Sites and causes 7/14: the Gut to Heart card's header row read "PPG 12.4  HVPG 10.2" over a chart whose brackets
// already print HVPG 10.2 and PPG 12.4: "redundant and makes the card crammed for no good reason"). One rule for every talk: a reading the instrument prints as a number of its own is not also
// a header reading of the same card, a card lists a reading once, and the Gut to Heart chart's brackets are exactly the readings `shownBy` says it prints.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import { headKeys, shownBy, tileKeys } from '../src/ui/deck/kit/card-tiles.js';
import { spansOf, AT_FP } from '../src/ui/charts/profile/layout.generated.js';

type Slide = { id: string; tool?: { kind?: string; spans?: string[] }; tiles?: string[]; data?: unknown };
const every = async (): Promise<{ key: string; s: Slide }[]> => {
  const out: { key: string; s: Slide }[] = [];
  for (const id of SOURCE_IDS) for (const s of (await loadSource(id)).slides as unknown as Slide[]) out.push({ key: `${id}/${s.id}`, s });
  return out;
};

test('the readings a Gut to Heart card says it prints are the brackets and stations its chart draws, for every spans a slide can ask for', () => {
  for (const spans of [undefined, [], ['hvpg'], ['ppg'], ['hvpg', 'ppg'], ['hvpg', 'eus', 'ppg'], ['eus'], ['nonsense']] as (string[] | undefined)[]) {
    const drawn = (spansOf(spans) as readonly (readonly string[])[]).map(([k]) => k!).sort();
    const stations = Object.values(AT_FP as Record<string, string>);
    assert.deepEqual([...shownBy({ tool: { kind: 'profile', spans } }) as string[]].sort(), [...drawn, ...stations].sort(), `spans ${JSON.stringify(spans)}`);
  }
});

test('no talk\'s data card repeats a reading: the header never says what its chart prints, and says nothing twice', async () => {
  const bad: string[] = [];
  for (const { key, s } of await every()) {
    for (const phone of [false, true]) {
      const head = headKeys(s, phone) as string[], tiles = tileKeys(s, phone) as string[], printed = shownBy(s) as string[];
      for (const k of head) if (printed.includes(k)) bad.push(`${key}: ${k} is in the header and printed by its ${s.tool?.kind}`);
      if (new Set(head).size !== head.length) bad.push(`${key}: the header says a reading twice (${head})`);
      if (new Set(tiles).size !== tiles.length) bad.push(`${key}: a tile twice (${tiles})`);
    }
  }
  assert.deepEqual(bad, []);
});

test('the Sites and causes cards (HVPG and PPG brackets on the chart) have no HVPG or PPG in their header row, on a phone too', async () => {
  const sites = (await every()).filter((x) => x.key.startsWith('sites/') && x.s.tool?.kind === 'profile');
  assert.ok(sites.length >= 8);
  for (const { key, s } of sites) for (const phone of [false, true]) {
    const head = headKeys(s, phone) as string[];
    assert.ok(!head.includes('hvpg') && !head.includes('ppg'), `${key}: ${head}`);
  }
});

test('the talk-long Trace and the HVPG tracing leave the HVPG out of their header row; the beat-by-beat record prints its HVPG and PV itself, so its header says neither (4 Dec)', async () => {
  for (const { key, s } of await every()) {
    const k = s.tool?.kind, head = headKeys(s, false) as string[];
    if (k === 'hvpg' || (k === 'trace' && (s.tool as { range?: string }).range !== 'beats')) assert.ok(!head.includes('hvpg'), `${key}: ${head}`);
  }
  assert.deepEqual(shownBy({ tool: { kind: 'trace', range: 'beats' } }), ['hvpg', 'pv', 'whvp', 'fhvp', 'hr']);
  // (a two-line chart over time prints both lines' values, on a phone too, whatever keepTiles says)
  for (const { key, s } of await every()) if (s.tool?.kind === 'flowtime') for (const phone of [false, true]) {
    const head = headKeys(s, phone) as string[];
    const lines: string[] = (s.tool as { lines?: string[] }).lines ?? [];
    assert.ok(!head.some((k) => lines.includes(k)), `${key}: ${head} repeats ${lines}`);
  }
});

// The Trace card's header leaves the HVPG out because the chart's readings row prints it, so the row can never be the thing that gives way: the latest state's HVPG is printed on every
// talk-long Trace slide of every talk, at every phone, tablet and Mac width, and in every box height from a very short one to a tall one.
import { traceFrame } from '../src/ui/charts/trace/frame.ts';
import { chainFor } from '../src/ui/charts/trace/data.ts';
import { f1 } from '../src/ui/charts/trace/model.ts';
import { ctxOf } from './charts-helpers.ts';
import { minusFixed } from '../src/ui/charts/kit/num.js';
import { copiedDecks, resultsOf, stateOfSlides } from './helpers-deck-chain.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';

test('every talk-long Trace slide prints its latest HVPG under the plot, at every width and box height', async () => {
  let slides = 0, frames = 0;
  for (const d of await copiedDecks()) {
    const idx = d.slides.flatMap((s, i) => {
      const t = (s.tool ?? {}) as { kind?: string; range?: string; style?: string };
      return t.kind === 'trace' && t.range === 'talk' && t.style !== 'milestones' ? [i] : [];
    });
    if (!idx.length) continue;
    const results = await resultsOf(d, idx.at(-1)), stateOf = stateOfSlides(d.slides as never);
    for (const i of idx) {
      const s = d.slides[i] as { id: string; tool: Record<string, unknown> };
      const chain = chainFor(d.slides as never, stateOf, results.map((r) => r && { fp: r.fp as never, params: r.params }), i, s.tool as never);
      if (!chain.length) continue;
      slides++;
      for (const [w, dev] of [[300, 'phone-portrait'], [358, 'phone-portrait'], [440, 'phone-portrait'], [700, 'tablet-portrait'], [900, 'desktop']] as const) {
        for (const height of [undefined, 120, 180, 240, 320, 480]) {
          const f = traceFrame({ pts: chain, bands: s.tool.bands as never, gap: s.tool.gap as never, height }, ctxOf('light', w, dev));
          const said = f.shapes.filter((x): x is TextShape => x.k === 'text');
          frames++;
          assert.ok(said.some((x) => x.s === 'HVPG' && x.anchor !== 'middle'), `${d.id}/${s.id} ${w}x${height}: no HVPG row`);
          assert.ok(said.some((x) => x.s === f1(chain.at(-1)!.fp.hvpg) && x.anchor === 'middle'), `${d.id}/${s.id} ${w}x${height}: the latest HVPG ${f1(chain.at(-1)!.fp.hvpg)} is not printed`);
        }
      }
    }
  }
  assert.ok(slides >= 4 && frames >= 100, `${slides} slides, ${frames} frames`);
});

// The varix and wall-stress charts by HVPG say the case's numbers on the chart (a dot and the value on each line at the marker, the HVPG over the axis), so their card's header does not
// (Mohammad, 3 Dec 2026: "you could just call out the numbers on the chart and remove the redundant header"). Every curve of that family, in every talk, at every card width, in every look.
import { allCopiedDecks } from '../src/ui/charts/baked/make.ts';
import { bakedById, trustBaked } from '../src/ui/charts/baked/store.ts';
import { curveKey, goalOf } from '../src/ui/charts/curve/data.ts';
import { curveFrame } from '../src/ui/charts/curve/frame.ts';
import { caseCallouts } from '../src/ui/deck/kit/card-tiles.js';
import { LOOK_IDS } from '../src/looks/looks.ts';
import { judge } from './charts-helpers.ts';
import { ensureChartsBaked } from './baked-decks.ts';

test('every varix / wall-stress chart calls out the case\'s HVPG, varix and wall stress on the chart, one source with the tiles, and its header holds none of them', async () => {
  ensureChartsBaked();
  type Any = any;
  let charts = 0, said = 0;
  for (const d of await allCopiedDecks()) {
    if (!trustBaked(d)) continue;
    const b = bakedById(d.id)!;
    (d.slides as Any[]).forEach((s, i) => {
      const t = s.tool, id = `${d.id}/${s.id}`;
      if (!caseCallouts(t).length) return;
      const head = headKeys(s, false) as string[];
      assert.ok(!head.includes('hvpg'), `${id}: the HVPG is on the chart, not in the header`);
      if (t.lines.includes('varix')) assert.ok(!head.includes('varix'), `${id}: the varix is on the chart, not in the header`);
      const work = b.curves[curveKey(t, id)] as Any, st = b.states[i] as Any;
      const goal = st ? goalOf(t, work?.s ?? null, { fp: st.fp, params: st.params } as Any, null as Any) : null;
      if (!goal || !Number.isFinite(goal.x)) return;
      charts++;
      for (const [w, dev] of [[300, 'phone-portrait'], [350, 'phone-portrait'], [440, 'phone-portrait'], [532, 'desktop'], [790, 'tablet-portrait']] as const) {
        for (const look of LOOK_IDS) {
          const o = curveFrame({ tool: t, ser: work?.s ?? null, dots: work?.dd, goal, atX: goal.x }, ctxOf(look, w, dev));
          judge(o.frame, look);
          const words = (o.frame.shapes as Any[]).filter((x) => x.k === 'text').map((x) => x.s as string);
          const want: string[] = [`HVPG ${minusFixed(goal.x as number, 1)}`, ...caseCallouts(t).map((k: string) => {
            const j = t.lines.indexOf(k), y = goal.ys[j] as number;
            return k === 'wall' ? `${Math.round(y)}%` : `${minusFixed(y, 1)} mm`;
          })];
          // (a one-line chart says the HVPG in the words under its large reading, "at HVPG 18.0": docs/decisions.md, 22 Dec 2026)
          for (const x of want) { assert.ok(words.some((q) => q === x || q.endsWith(`at ${x}`)), `${id} at ${w} (${look}): "${x}" is not on the chart (${words.join(' | ')})`); said++; }
        }
      }
    });
  }
  // (4 charts since the ten-deck and six-deck cuts, 11 Dec)
  assert.ok(charts >= 4 && said >= 100, `${charts} charts, ${said} callouts`);
});

test('a slide with the HVPG scale (or a trial card in its place, which shows no HVPG fall at all, D1 3 Dec 2026) puts no "HVPG fall" in its header', async () => {
  const hit = (await every()).filter((x) => x.s.tool?.kind === 'trial' && (x.s.tool as { pressure?: boolean }).pressure);
  assert.ok(hit.length >= 6, `${hit.length} slides`);
  for (const { key, s } of hit) for (const phone of [false, true]) {
    assert.ok(!(headKeys(s, phone) as string[]).includes('hvpgFall'), `${key}: the fall is on the bar, not in the header`);
    assert.ok(!(tileKeys(s, phone) as string[]).includes('hvpgFall'), `${key}: nor a tile`);
  }
});
