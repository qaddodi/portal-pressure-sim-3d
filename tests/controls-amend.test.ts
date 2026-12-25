// The controls' changes the owner chose after the audit (decks/overlay/controls.ts, 26 Nov): the response buttons stand for no response (under the 10% cut-off), about 15%, and a strong response (20% or more) on each slide's own
// patient (re-solved here on the engine host in node, so an engine change that moves them fails), each responder button speaks, partial embolization is shown at 4 weeks, and
// "Fenestrae open" is gone. A re-copy that moves what an amendment anchors on fails here too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { chainOf, sequencer, type StepResult } from '../src/decks/hp/numbers.ts';
import { loadSource } from '../src/decks/source.ts';
import { AG_LOADERS } from '../src/decks/ag/raw.ts';
import { HP_LOADERS } from '../src/decks/hp/raw.ts';
import { controlsOf } from '../src/decks/controls.ts';
import { variantStateOf, type Seq } from '../src/ui/talk/variant-state.ts';
import { RESPONSE, RESPONSE_USUAL, RESPONSE_CUTS, BUTTON_DAYS, NO_COMPARE } from '../src/decks/overlay/controls.ts';
import type { CopiedDeck, CopiedSlide } from '../src/decks/hp/types.ts';

const RAW: Record<string, () => Promise<unknown>> = { ...AG_LOADERS, ...HP_LOADERS };
const copyOf = async (id: string) => (await RAW[id]!()) as CopiedDeck;
const nodeSeq: Seq = async (steps, base) => {
  const got: { fp?: unknown; snap?: unknown; params?: unknown }[] = [];
  const core = createCore((m: { type: string; i?: number; fp?: unknown; snap?: unknown; params?: unknown }) => { if (m.type === 'seqStep') got[m.i!] = m; });
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps, base, reqId: 1 });
  core.dispose();
  return got;
};

for (const key of Object.keys(RESPONSE)) {
  test(`${key}: None falls short of a response (under ${RESPONSE_CUTS.none}%), Usual about ${RESPONSE_USUAL}%, Strong ${RESPONSE_CUTS.strong}% or more; the slide's own is Usual, and None and Strong bring their lines`, { timeout: 300_000 }, async () => {
    const [deckId, slideId] = key.split('/') as [string, string];
    const d = await loadSource(deckId), slides = d.slides as CopiedSlide[], i = slides.findIndex((s) => s.id === slideId), s = slides[i]!;
    const seq = sequencer(1), core = createCore((m: never) => seq.message(m));
    core.handle({ type: 'run', running: false });
    await core.handle({ type: 'sequence', steps: chainOf(slides.slice(0, i + 1)), reqId: 1 });
    core.dispose();
    const res = (seq.results as StepResult[]).slice(1);
    const base = res[slides.findIndex((x) => x.id === s.hvpgResp)]!.fp.hvpg as number;
    const fall = (h: number) => (100 * (base - h)) / base;
    const opts = controlsOf(s)!.compare!.opts;
    assert.deepEqual(opts.map((o) => !!o.own), [false, true, false], 'the slide\'s own state is the usual responder\'s');
    assert.deepEqual(opts.map((o) => !!o.line), [true, false, true], 'None and Strong speak; Usual keeps the slide\'s line');
    const falls: number[] = [];
    for (const [k, o] of opts.entries()) {
      const got = o.own ? { state: { fp: res[i]!.fp } } : await variantStateOf(nodeSeq, new Map(), { slideKey: key }, o, res[i], undefined);
      const f = fall(got!.state!.fp.hvpg as number);
      falls.push(f);
      // (judged by the response cut-offs, not by exact percentages: Mohammad, 6 Dec 2026; the falls must also climb None < Usual < Strong)
      if (k === 0) assert.ok(f > 0 && f < RESPONSE_CUTS.none, `${o.label}: the HVPG falls ${f.toFixed(1)}%, not short of a response (under ${RESPONSE_CUTS.none}%)`);
      else if (k === 1) assert.ok(Math.abs(f - RESPONSE_USUAL) <= 1.5, `${o.label}: the HVPG falls ${f.toFixed(1)}%, not about ${RESPONSE_USUAL}%`);
      else assert.ok(f >= RESPONSE_CUTS.strong, `${o.label}: the HVPG falls ${f.toFixed(1)}%, under ${RESPONSE_CUTS.strong}%`);
    }
    // (the speaker notes type what the three buttons give: the typed 5, 15 and 22 stood after the gains were re-solved to 2, 15 and 26, 22 Dec 2026)
    const notes = String((s as { notes?: unknown }).notes ?? '');
    if (key === 'carvedilol/start') assert.ok(notes.includes(`falls about ${Math.round(falls[0]!)}%, with a usual responder about ${Math.round(falls[1]!)}% and with a strong responder about ${Math.round(falls[2]!)}%`), `${key}: the notes say what the buttons give (${falls.map((x) => x.toFixed(1)).join(', ')})`);
  });
}

test('the other amendments find what they anchor on in the copy, and land', async () => {
  for (const [k, b] of Object.entries(BUTTON_DAYS)) {
    const [deckId, slideId, label] = k.split('/') as [string, string, string];
    const copy = (await copyOf(deckId)).slides.find((s) => s.id === slideId) as { compare?: { label: string }[] } | undefined;
    assert.ok(copy?.compare?.some((o) => o.label === label), `${k}: the copy has the button`);
    const o = controlsOf((await loadSource(deckId)).slides.find((s) => s.id === slideId)!)!.compare!.opts.find((x) => x.label === b.label)!;
    assert.equal(o.days, b.days, `${k}: lives ${b.days} days`);
  }
  for (const k of NO_COMPARE) {
    const [deckId, slideId] = k.split('/') as [string, string];
    assert.ok((await copyOf(deckId)).slides.find((s) => s.id === slideId)?.compare, `${k}: the copy has the row`);
    assert.equal(controlsOf((await loadSource(deckId)).slides.find((s) => s.id === slideId)!)?.compare, undefined, `${k}: the row is gone`);
  }
});
