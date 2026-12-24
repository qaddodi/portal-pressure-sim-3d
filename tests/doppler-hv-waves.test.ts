// Hepatic vein Doppler on a slide (Mohammad, 23 Nov, "Restore a, v, S, D waves on hepatic Doppler"): the slide's own patient plays as a replay of the record (tests/doppler-pin.test.ts). The replay was cut at
// 1 s of clock time, part-way through a beat, and its loop blended the late diastole (where the atrial reversal sits) into the start: the trace had V-shaped dips, nothing above the baseline, "Biphasic",
// and the display put the baseline at the top (no room for a reversal). The replay now loops whole beats (about a breath's worth) and joins their ends level. For every hepatic vein slide that names its waves:
// the patient's own record through the engine in node (no browser), the slide's state pinned, the replay read as the page reads it: the same pattern word as the live record, and for the healthy patient the four
// waves named in order (a above the baseline, S and D below it, v between them) with room above the baseline. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { loadAgDeck } from '../src/decks/ag/index.ts';
import { loadHpDeck } from '../src/decks/hp/index.ts';
import { chainOf, sequencer } from '../src/decks/hp/numbers.ts';
import { SampleFeed } from '../src/ui/tests/feed.ts';
import { DopplerModel } from '../src/ui/tests/doppler/model.ts';
import { hvWaves } from '../src/ui/tests/doppler/waves.ts';
import { useDopplerProbe } from '../src/ui/tests/doppler/probe-state.ts';
import { setSlidePin } from '../src/ui/tests/slide/pin.ts';
import { EDGES } from '../src/engine/hales/portal/topology.js';
import type { CopiedDeck } from '../src/decks/hp/types.ts';

type Any = any;
const EN = (EDGES as unknown[]).length;
const frame = () => ({ clock: 'hemo', running: true, speed: 1, settling: false, D: new Float32Array(EN).fill(12), Q: new Float32Array(EN), metrics: {} });
const KEYS = ['t', 'ph', 'vel', 'pvVel', 'hvVel'] as const;

/** The patient's own record of a vessel through the engine, 8 s of the bedside clock, as the page's feed takes it. */
async function liveRecord(preset: string, vessel: string): Promise<Record<string, number[]>> {
  const out: Any[] = [];
  const core = createCore((m: never) => out.push(m));
  await core.handle({ type: 'init' });
  await core.handle({ type: 'run', running: false });
  await core.handle({ type: 'preset', id: preset, reqId: 1 });
  await core.handle({ type: 'probe', id: vessel });
  await core.handle({ type: 'history', secs: 8, reqId: 9 });
  for (let q = 0; q < 400 && !out.find((m) => m.type === 'history'); q++) await new Promise((r) => setTimeout(r, 25));
  const s = out.find((m) => m.type === 'history')?.samples;
  core.dispose();
  assert.ok(s?.t?.length, `${preset}: the engine gave a record`);
  const rec: Record<string, number[]> = {};
  for (const k of KEYS) rec[k] = Array.from(s[k] as ArrayLike<number>).filter((_, i) => i % 5 === 0);   // (every fifth: the 20 ms the worker's tick hands a page)
  return rec;
}
/** The record given to a feed in half-second pieces, as frames bring it. */
function chunks(rec: Record<string, number[]>, secs = 0.5): Record<string, number[]>[] {
  const out: Record<string, number[]>[] = [], t0 = rec.t![0]!;
  let from = 0;
  for (let i = 1; i <= rec.t!.length; i++) if (i === rec.t!.length || rec.t![i]! - t0 >= (out.length + 1) * secs) { out.push(Object.fromEntries(KEYS.map((k) => [k, rec[k]!.slice(from, i)]))); from = i; }
  return out;
}

interface Hit { deck: string; id: string; preset: string; vessel: string; fp: Record<string, unknown> }
async function hepaticSlides(): Promise<Hit[]> {
  const hits: Hit[] = [];
  const decks = [await loadAgDeck('doppler'), await loadHpDeck('outflow')] as unknown as CopiedDeck[];
  for (const d of decks) {
    for (let i = 0; i < d.slides.length; i++) {
      const s = d.slides[i] as Any;
      if (!(s.tool?.kind === 'doppler' && s.tool.waves)) continue;
      const seq = sequencer(1);
      const core = createCore((m: never) => seq.message(m));
      core.handle({ type: 'run', running: false });
      await core.handle({ type: 'sequence', steps: chainOf(d.slides.slice(0, i + 1)), reqId: 1 });
      core.dispose();
      const fp = seq.results[i + 1]?.fp as Record<string, unknown> | undefined;
      assert.ok(fp, `${d.id}/${s.id}: the slide has a state`);
      hits.push({ deck: d.id, id: s.id, preset: s.preset ?? 'healthy', vessel: s.tool.vessel, fp });
    }
  }
  return hits;
}

test('a hepatic vein slide replays its patient with its waves: the same pattern as the live record, the four waves named on the healthy one', async () => {
  const hits = await hepaticSlides();
  assert.ok(hits.length >= 4, `${hits.length} hepatic vein slides that name their waves`);
  const bad: string[] = [];
  for (const h of hits) {
    const rec = await liveRecord(h.preset, h.vessel);
    const pieces = chunks(rec);
    useDopplerProbe.setState({ probe: h.vessel, gate: null });
    // (the live record alone: what the instrument reads off the Tests card, no slide)
    setSlidePin(null);
    const feed0 = new SampleFeed(); const live = new DopplerModel();
    // (the word of the deepest reversal in the live record's last breath, 5 s: a reversal comes and goes with the breath, and the replay holds the breath whole)
    const DEPTH = ['Monophasic', 'Biphasic', 'Triphasic', 'Large reversal'], words: string[] = [];
    for (const p of pieces) { feed0.adopt({ jump: false, probe: h.vessel, samples: p } as never); live.ingest(frame(), feed0); words.push(live.report().pattern); }
    const want = words.slice(-10).sort((x, y) => DEPTH.indexOf(y) - DEPTH.indexOf(x))[0]!;
    // (the slide: its state pinned, the record growing half a second at a time, then ten seconds of replay)
    setSlidePin(h.fp as never);
    const feed = new SampleFeed(); const m = new DopplerModel() as Any; m.slide = true; m.configure({ waves: true });
    let first: string | null = null;
    for (const p of pieces) { feed.adopt({ jump: false, probe: h.vessel, samples: p } as never); m.ingest(frame(), feed); }
    for (let k = 0; k < 40; k++) {
      if (m.synth) m.synth.wall -= 250;
      m.ingest(frame(), feed);
      if (m.synth && first == null) first = m.report().pattern;
    }
    assert.ok(m.synth && m.tpl, `${h.deck}/${h.id}: the replay is standing`);
    const rep = m.report();
    const tag = `${h.deck}/${h.id} (${h.preset})`;
    if (rep.pattern !== want) bad.push(`${tag}: reads "${rep.pattern}", its live record reads "${want}"`);
    if (first !== want) bad.push(`${tag}: the replay's first reading is "${first}", not "${want}"`);
    // the template is whole beats: it starts and ends on beat marks and holds at least 3 s
    assert.ok(m.tpl.L >= 3, `${tag}: the template holds ${m.tpl.L.toFixed(2)} s`);
    const marks: number[] = []; for (let j = Math.max(0, m.beatN - 16); j < m.beatN; j++) marks.push(m.rd.beatT[j % 16]);
    const near = (x: number) => marks.some((b) => Math.abs(b - x) < 0.021);
    if (!near(m.tpl.t0) || !near(m.tpl.t0 + m.tpl.L)) bad.push(`${tag}: the template is cut part-way through a beat`);
    if (h.preset === 'healthy') {
      const tNow = m.buf[m.buf.length - 1][0] as number, sgn = m.rd.pol() as number;
      const starts = m.beatStarts() as number[];
      const w = hvWaves(m.buf, tNow - 6, tNow, sgn, starts);
      assert.ok(w, `${tag}: a, S, v and D are named on a beat of the replay`);
      const [a, S, v, D] = w!;
      // (S sits in the beat after its start, D after the v turn: the forward flow just before a start, the a wave's recovery, is neither)
      const start = Math.max(...starts.filter((b) => b <= S[0] + 1e-6));
      assert.ok(S[0] - start > 0.08 && S[0] - start < 0.35, `${tag}: S is ${(S[0] - start).toFixed(2)} s after its beat's start`);
      assert.ok(D[0] - start > 0.3 && D[0] - start < 0.8, `${tag}: D is ${(D[0] - start).toFixed(2)} s after its beat's start`);
      assert.deepEqual([a[2], S[2], v[2], D[2]], ['a', 'S', 'v', 'D']);
      const ys = (m.buf as number[][]).filter((q) => q[0]! >= tNow - 6).map((q) => sgn * q[1]!), top = Math.max(...ys), bot = Math.min(...ys);
      assert.ok(top > 0.5, `${tag}: the atrial reversal rises above the baseline (${top.toFixed(1)})`);
      assert.ok(a[1] > bot * 0.15, `${tag}: the a wave sits at the baseline (${a[1].toFixed(1)}, the deepest forward flow ${bot.toFixed(1)})`);
      assert.ok(S[1] < -5 && D[1] < -5, `${tag}: S and D are below it (${S[1].toFixed(1)}, ${D[1].toFixed(1)})`);
      assert.ok(a[0] < S[0] && S[0] < v[0] && v[0] < D[0], `${tag}: in the order a, S, v, D`);
      assert.ok(v[1] > S[1] && v[1] > D[1], `${tag}: v is the turn toward the baseline between the two troughs`);
      assert.ok(D[0] - S[0] > 0.2, `${tag}: S and D are two minima`);
      m.frameFor(400, 190, 1000, rep.aria);
      // (room above the baseline, in cm/s: the scale's share above it. The display rounds the baseline to a tenth of the height and puts a forward-only trace at 0.1, so the rule is the room the reversal needs, not a fixed
      // fraction: the healthy hepatic vein's forward peak read 54.7 cm/s before hales-engine PR 68 and 64.8 after, which moved its a wave under 8 % of it and the baseline from 0.2 to 0.1 of the height, the reversal still whole)
      const { baseF, scale } = m.scaleSt as { baseF: number; scale: number };
      assert.ok(baseF > 0 && baseF < 0.5, `${tag}: the baseline stands under the top of the trace (${baseF})`);
      const room = scale * baseF / (1 - baseF);
      assert.ok(room >= top * 1.2, `${tag}: the baseline leaves room above it for the reversal (${room.toFixed(1)} cm/s of room, the reversal ${top.toFixed(1)})`);
      assert.equal(rep.pattern, 'Triphasic');
    }
  }
  setSlidePin(null);
  assert.deepEqual(bad, []);
});

test('the healthy hepatic vein\'s live record: on every beat S is the wave after the beat start and D the one after v, 0.2 s or more apart, whatever part of the breath', async () => {
  const rec = await liveRecord('healthy', 'RHV_IVC');
  const t = rec.t!, ph = rec.ph!, starts: number[] = [];
  for (let i = 1; i < ph.length; i++) if (ph[i]! < ph[i - 1]! - 0.5) starts.push(t[i]!);
  assert.ok(starts.length >= 6, `${starts.length} beat starts in the record`);
  const buf = t.map((x, i) => [x, rec.vel![i]!]);
  const seen = new Set<number>(); let named = 0;
  // (every window end from 3 s on, so each beat is the newest whole one in turn)
  for (let e = 3; e <= t[t.length - 1]! - t[0]!; e += 0.1) {
    const tEnd = t[0]! + e, win = buf.filter((q) => q[0]! <= tEnd);
    const w = hvWaves(win, tEnd - 6, tEnd, -1, starts.filter((b) => b <= tEnd));
    if (!w) continue;
    const [a, S, , D] = w, start = Math.max(...starts.filter((b) => b <= S[0] + 1e-6));
    assert.ok(S[0] - start > 0.08 && S[0] - start < 0.35, `S is ${(S[0] - start).toFixed(2)} s after its beat's start (window to ${e.toFixed(1)} s)`);
    assert.ok(D[0] - S[0] > 0.2, `S and D are ${(D[0] - S[0]).toFixed(2)} s apart`);
    assert.ok(a[0] < S[0], 'a comes before S');
    if (!seen.has(start)) { seen.add(start); named++; }
  }
  assert.ok(named >= 3, `${named} different beats were named`);
});
