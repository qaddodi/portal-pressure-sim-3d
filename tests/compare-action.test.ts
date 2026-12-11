// A compare button that changes the slide's own action (decks/controls.ts `action`): "Next day, no albumin" and "Next day, albumin" on the two large-volume paracentesis slides
// (Ascites lvp, Albumin tap). The slide's step is lived again from the slide before's state with the tap's albumin patched in and one day after it (ui/talk/variant-state.ts), so the
// kidney's day after the tap carries the choice. Node only: the engine host, no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { chainOf, sequencer, stepOf, type StepResult } from '../src/decks/hp/numbers.ts';
import { loadSource } from '../src/decks/source.ts';
import { controlsOf, type CompareOpt } from '../src/decks/controls.ts';
import { variantStateOf, replayOf, changesAction, patchAction, type Seq, type Replay } from '../src/ui/talk/variant-state.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';

const nodeSeq: Seq = async (steps, base) => {
  const got: { fp?: unknown; snap?: unknown; params?: unknown }[] = [];
  const core = createCore((m: { type: string; i?: number; fp?: unknown; snap?: unknown; params?: unknown }) => { if (m.type === 'seqStep') got[m.i!] = m; });
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps, base, reqId: 1 });
  core.dispose();
  return got;
};

test('patchAction lays a change on the action of its kind and leaves the others', () => {
  assert.deepEqual(patchAction({ kind: 'paracentesis', mL: 6500 }, { kind: 'paracentesis', albumin: true }), { kind: 'paracentesis', mL: 6500, albumin: true });
  assert.deepEqual(patchAction([{ kind: 'bleed', mL: 300 }, { kind: 'paracentesis', mL: 6500 }], { kind: 'paracentesis', albumin: false }), [{ kind: 'bleed', mL: 300 }, { kind: 'paracentesis', mL: 6500, albumin: false }]);
  assert.equal(patchAction(undefined, { kind: 'paracentesis', albumin: true }), undefined);
  assert.ok(changesAction([{ action: { albumin: true } } as unknown as CompareOpt]));
  assert.ok(!changesAction([{} as CompareOpt]) && !changesAction(undefined));
});

async function press(deckId: string, slideId: string) {
  const d = await loadSource(deckId);
  const slides = d.slides as CopiedSlide[], i = slides.findIndex((s) => s.id === slideId);
  assert.ok(i > 0, `${deckId}/${slideId} exists`);
  const seq = sequencer(1), core = createCore((m: never) => seq.message(m));
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps: chainOf(slides.slice(0, i + 1)), reqId: 1 });
  core.dispose();
  const res = (seq.results as StepResult[]).slice(1), s = slides[i]!, opts = controlsOf(s)!.compare!.opts as CompareOpt[];
  const replay = replayOf(stepOf(s) as Replay['step'], res[i - 1], changesAction(opts));
  assert.ok(replay, 'the tap slide is replayed from the slide before');
  const out: Record<string, { una: number; renin: number; asc: number }> = {};
  for (const o of opts) {
    const got = await variantStateOf(nodeSeq, new Map(), { slideKey: `${deckId}/${slideId}`, ...(replay && o.how === 'params' ? { replay } : {}) }, o, res[i], res[i - 1]);
    const fp = (got?.state?.fp ?? res[i]!.fp) as { una: number; renin: number; asc?: number; ascites?: number };
    out[o.label] = { una: fp.una, renin: fp.renin, asc: Number(fp.asc ?? fp.ascites) };
  }
  return { out, own: res[i]!.fp as { una: number; renin: number } };
}

for (const [deck, slide] of [['ascites', 'lvp'], ['albumin', 'tap']] as const) {
  test(`${deck}/${slide}: a day after the tap, the kidney answers the tap more without albumin than with it`, async () => {
    const { out, own } = await press(deck, slide);
    const at = out['At paracentesis']!, no = out['Next day, no albumin']!, yes = out['Next day, albumin']!;
    assert.ok(no && yes && at, 'the three buttons answered');
    assert.equal(at.una, own.una, 'the slide\'s own button is the slide\'s own state');
    assert.ok(no.una < 75, `no albumin: urine sodium ${no.una} is retaining`);
    assert.ok(yes.una > no.una + 10, `albumin: urine sodium ${yes.una} holds better than ${no.una}`);
    assert.ok(no.renin > 4 && yes.renin < no.renin * 0.85, `renin ${yes.renin} with albumin against ${no.renin} without`);
  });
}
