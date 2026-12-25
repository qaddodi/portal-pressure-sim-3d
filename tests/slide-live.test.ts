// Bug hunt 4 Dec, S-1 and S-6: a slide's cards follow the live model by ONE rule read from the frame (ui/talk/slide-live.ts), never a flag each control must remember to raise.
// S-1: on the 19 what-if slider slides, mid-drag, the figure and its labels moved while the tiles and words waited for the slider to rest (only the strain raised the old flag).
// S-6: the flag was global and cleared by a component unmounting, so the next slide's cards could read a recovering model.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setLiveSlide, judgeLive } from '../src/ui/talk/slide-live.ts';
import { slideLive, slideFp, setSlidePin } from '../src/ui/tests/slide/pin.ts';
import { setShownFp, settledFrame, setMorphToShown } from '../src/scene/labels/settled.ts';
import { readFrame } from '../src/ui/tests/slide/reads.ts';
import { adoptFrame } from '../src/engine/store.ts';
import { useVariant } from '../src/ui/talk/variant-words.ts';
import { useLapse } from '../src/decks/hp/lapse.ts';
import { useProc, NO_PROC } from '../src/ui/deck/procs-state.ts';
import { copiedDecks } from './helpers-deck-chain.ts';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { chainOf, sequencer } from '../src/decks/hp/numbers.ts';
import { patchOf } from '../src/decks/controls.ts';
import { strainHold } from '../src/ui/talk/controls-run.ts';
import { stationP } from '../src/ui/action/read.ts';
import { fmtPressure } from '../src/ui/text/line.ts';
import { valueText } from '../src/ui/text/tokens.ts';
import { tileView } from '../src/ui/cards/tile-model.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';

const FP = { pv: 17.7, at: { P: [17.7, 5.5, 3], Q: [1, 1] } };
const frame = (P: number[], morphing = false) => ({ P, Pf: P, Q: [1, 1], Qf: [1, 1], morphing });
const AWAY = frame([24.4, 9, 6]), HOME = frame([17.75, 5.5, 3]);

test('S-1 / S-6: live only once the slide has rested on its state and the model is away from it now; keyed by the slide and cleared the moment the slide changes', () => {
  setShownFp(FP);
  setLiveSlide('day/strain');
  judgeLive(AWAY);
  assert.equal(slideLive(), false, 'arriving (never yet at rest on the slide): the slide\'s own numbers');
  judgeLive(HOME);
  assert.equal(slideLive(), false, 'at rest on it');
  judgeLive(AWAY);
  assert.equal(slideLive('day/strain'), true, 'played away from it (a strain, a slider mid-drag): live');
  assert.equal(slideFp(), null, 'every pinned instrument reads the live model too');
  judgeLive(frame([24.4, 9, 6], true));
  assert.equal(slideLive(), false, 'a morph to another state is under way: not live');
  judgeLive(AWAY);
  judgeLive(HOME);
  assert.equal(slideLive(), false, 'back at rest: the slide\'s own numbers again');
  judgeLive(AWAY);
  assert.equal(slideLive('day/strain'), true);
  setLiveSlide('day/summary');
  assert.equal(slideLive(), false, 'the next slide: cleared at once');
  assert.equal(slideLive('day/strain'), false);
  judgeLive(AWAY);
  assert.equal(slideLive('day/summary'), false, 'and the next slide is not live until it has rested on its own state');
  setLiveSlide(null); setShownFp(null);
});

test('S-1: a state the slide shows instead (a pressed compare button or rested slider, a time-lapse, a procedure) keeps the cards on it', () => {
  const key = 'deck/s';
  setShownFp(FP); setLiveSlide(key); judgeLive(HOME);
  useVariant.getState().set(key, null, { fp: FP } as never);
  judgeLive(AWAY); assert.equal(slideLive(), false, 'pressed state');
  useVariant.getState().set(key, null, null);
  useLapse.setState({ key, d: 0, n: 30, done: false });
  judgeLive(AWAY); assert.equal(slideLive(), false, 'time-lapse playing');
  useLapse.setState({ key: '', d: 0, n: 0, done: false });
  useProc.setState({ ...NO_PROC, key, phase: 'play' });
  judgeLive(AWAY); assert.equal(slideLive(), false, 'procedure');
  useProc.setState(NO_PROC);
  judgeLive(AWAY); assert.equal(slideLive(), true, 'nothing of its own: live');
  setLiveSlide(null); setShownFp(null); setSlidePin(null);
});

test('choice A (25 Dec): a slide whose own bleed runs on holds its numbers, in the words and on the figure; a strain on it still goes live', () => {
  const hold = (on: boolean) => { try { strainHold(on); } catch { /* no engine in node: the button's own state is what is asked of it here */ } };
  const key = 'deck/bleed', bleeding = { ...AWAY, metrics: { pv: 24.4, bleeding: { rate: 50 } } };
  setShownFp(FP); setLiveSlide(key); judgeLive(HOME);
  judgeLive(bleeding);
  assert.equal(slideLive(), false, 'the words and the header keep the slide\'s numbers');
  const v = settledFrame(bleeding as never, FP as never) as unknown as { Pf: number[]; metrics: { pv: number } };
  assert.deepEqual([v.Pf, v.metrics.pv], [FP.at.P, 17.7], 'and so do the figure\'s labels');
  hold(true); judgeLive(bleeding);
  assert.equal(slideLive(key), true, 'strained: live');
  assert.equal(settledFrame(bleeding as never, FP as never), bleeding, 'on the figure too');
  hold(false); judgeLive(bleeding);
  assert.equal(slideLive(key), true, 'and until it has recovered');
  judgeLive(HOME); judgeLive(bleeding);
  assert.equal(slideLive(), false, 'recovered: held again');
  setLiveSlide('deck/next');
  assert.equal(settledFrame(bleeding as never, FP as never), bleeding, 'the next slide starts with nothing held');
  setLiveSlide(null); setShownFp(null);
});

// Every what-if slider of every talk, mid-drag (the slider half way, the live model resting there with the slider not yet rested): the rule makes the slide live, and the tile, the words
// and the figure's label print the same number for each station reading.
const KEY: Record<string, string> = { CONF: 'pv', SIN_R: 'whvp', RHV: 'fhvp', IVCS: 'ivc', RA: 'ra' };
test('S-1: on every what-if slider slide of every talk, mid-drag, the tile, the words and the figure\'s label print one number', async () => {
  let slides = 0, checked = 0;
  for (const d of await copiedDecks()) {
    const all = d.slides as CopiedSlide[];
    const sl = all.map((s, i) => ({ s, i })).filter((x) => (x.s as unknown as { whatIf?: { param?: unknown } }).whatIf?.param);
    if (!sl.length) continue;
    const seq = sequencer(1), core = createCore((m: never) => seq.message(m));
    core.handle({ type: 'run', running: false });
    await core.handle({ type: 'sequence', steps: chainOf(all.slice(0, Math.max(...sl.map((x) => x.i)) + 1) as never), reqId: 1 });
    core.dispose();
    for (const { s, i } of sl) {
      const w = (s as unknown as { whatIf: { param: string | string[]; min: number; max: number } }).whatIf, paths = Array.isArray(w.param) ? w.param : [w.param];
      const own = seq.results[i + 1] as unknown as { base: unknown; fp: { at: { P: ArrayLike<number>; Q: ArrayLike<number> } } & Record<string, unknown> };
      const got: { fp?: Record<string, unknown> }[] = [];
      const c = createCore((m: { type: string; i?: number }) => { if (m.type === 'seqStep') got[m.i!] = m as never; });
      c.handle({ type: 'run', running: false });
      await c.handle({ type: 'sequence', steps: [{ params: patchOf(paths, (w.min + w.max) / 2) }], base: own.base, reqId: 1 });
      c.dispose();
      const mid = got[0]?.fp as { at: { P: ArrayLike<number>; Q: ArrayLike<number> } } & Record<string, number>;
      assert.ok(mid?.at?.P && own?.fp?.at?.P, `${d.id}/${s.id}: states`);
      const key = `${d.id}/${s.id}`;
      setShownFp(own.fp); setLiveSlide(key);
      judgeLive({ P: own.fp.at.P, Pf: own.fp.at.P, Q: own.fp.at.Q, Qf: own.fp.at.Q });
      // (the live frame mid-drag: the model at the slider's half way; its bar readings are the fingerprint's, the one function liveFp builds the tiles' state with)
      const live = { P: Float32Array.from(mid.at.P), Pf: Float32Array.from(mid.at.P), Q: Float32Array.from(mid.at.Q), Qf: Float32Array.from(mid.at.Q), metrics: { pv: mid.pv, whvp: mid.whvp, fhvp: mid.fhvp, ivc: mid.ivc, ra: mid.ra, vitals: { ra: mid.ra } } };
      judgeLive(live);
      const moved = Object.values(KEY).some((k) => Math.abs(Number(mid[k]) - Number(own.fp[k])) > 0.3);
      if (moved) assert.equal(slideLive(key), true, `${key}: mid-drag, the cards follow the live model`);
      if (!slideLive(key)) continue;
      slides++;
      for (const [id, k] of Object.entries(KEY)) {
        if (!Number.isFinite(Number(mid[k]))) continue;
        const v = settledFrame(live as never, own.fp as never) as unknown as typeof live;
        const label = fmtPressure(stationP(v as never, id, v.Pf));
        assert.equal(tileView(k, mid).text, label, `${key}: the ${k} tile and the ${id} label`);
        // (a reading the words give as a word, "Use the PSG" beside a stent, is not a number to compare)
        const words = valueText(k, mid).replace(/\s*mmHg$/, '');
        if (/^-?\d/.test(words)) assert.equal(words, label, `${key}: the words' ${k} and the ${id} label`);
        checked++;
      }
    }
  }
  setLiveSlide(null); setShownFp(null);
  assert.ok(slides >= 15, `${slides} slider slides went live mid-drag`);
  assert.ok(checked >= 60, `${checked} readings checked`);
});

// While the figure eases to the slide's state (the slide change's morph) a label and a reading print the slide's numbers, as its words do; the old patient's and the blend are never printed.
test('a slide change\'s morph: the labels and the readings print the slide\'s own numbers all through it, and the live frame again once it has landed', () => {
  const mid = { ...AWAY, morphing: true, metrics: { pv: 99, ivc: 77 } };
  const FPV = { ...FP, ivc: 5.5 };
  assert.equal(settledFrame(mid, FPV as never), mid, 'no morph asked for the slide: the live frame (a procedure\'s or a slider\'s morph goes elsewhere)');
  setMorphToShown(true);
  const v = settledFrame(mid, FPV as never)!;
  assert.deepEqual([v.Pf, (v.metrics as { pv: number }).pv, (v.metrics as { ivc: number }).ivc], [FPV.at.P, 17.7, 5.5], 'morphing to the slide: its numbers');
  setSlidePin(FPV);
  const r = readFrame(mid as never) as unknown as { P: number[]; metrics: { pv: number } };
  assert.deepEqual([r.P, r.metrics.pv], [FPV.at.P, 17.7], 'a reading taken mid-morph with the slide\'s state pinned');
  setSlidePin(null);
  const f = (morphing: boolean) => ({ type: 'frame', morphing, jump: false, metrics: {}, params: undefined }) as never;
  adoptFrame(f(false));
  assert.equal(settledFrame(mid, FPV as never)!.Pf, FPV.at.P, 'a frame before the morph began does not end it');
  adoptFrame(f(true)); adoptFrame(f(false));
  assert.equal(settledFrame(mid, FPV as never), mid, 'landed: the flag is down, the next morph (a procedure\'s) reads live');
  setMorphToShown(true); setShownFp(null);
  assert.equal(settledFrame(mid, FPV as never), mid, 'leaving the slide ends it too');
});
