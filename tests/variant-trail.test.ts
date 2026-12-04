// Capture 94f3447 (4 Dec 2026, Albumin 4, Mac and iPhone): "No albumin" put 2.7 g/dL and 1.2 L in the words while the eight-week chart still drew long-term albumin's run (3.6 g/dL, 0.5 L).
// The cause: a button on a slide that lives days relived them without their trail (variant-state.ts dropped `step.trail`), and the chart read the slide's own trail.
// This presses every parameter button of every slide whose time-lapse chart reads a trail, in every talk, on the engine host in node, and checks the chart gets the button's own run,
// ending where the words say it ends.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { chainOf, sequencer, stepOf } from '../src/decks/hp/numbers.ts';
import { controlsOf, type CompareOpt } from '../src/decks/controls.ts';
import { replayOf, variantStateOf, type Own, type Picked, type Replay, type Seq } from '../src/ui/talk/variant-state.ts';
import { trailKeys } from '../src/ui/charts/flowtime/model.ts';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';

const nodeSeq: Seq = async (steps, base) => {
  const got: { fp?: unknown; snap?: unknown; params?: unknown }[] = [];
  const core = createCore((m: { type: string; i?: number }) => { if (m.type === 'seqStep') got[m.i!] = m as never; });
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps, base, reqId: 1 });
  core.dispose();
  return got;
};

async function chain(slides: readonly CopiedSlide[], upto: number): Promise<Own[]> {
  const seq = sequencer(1), core = createCore((m: never) => seq.message(m));
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps: chainOf(slides.slice(0, upto + 1)), reqId: 1 });
  core.dispose();
  return (seq.results as unknown as Own[]).slice(1);
}

type Trail = readonly (readonly number[])[];

test('every parameter button of a slide that lives days gives its time-lapse chart its own run, ending at the numbers the words print', async () => {
  let pressed = 0;
  for (const id of SOURCE_IDS) {
    const d = (await loadSource(id)) as unknown as { slides: CopiedSlide[] };
    let states: Own[] | null = null;
    for (let i = 1; i < d.slides.length; i++) {
      const s = d.slides[i]!, tool = s.tool as { kind?: string; lines?: readonly string[] } | undefined, c = controlsOf(s);
      if (tool?.kind !== 'flowtime' || !c?.compare) continue;
      const opts = (c.compare.opts as CompareOpt[]).filter((o) => o.how === 'params' && !o.days);
      if (!opts.length) continue;
      states ??= await chain(d.slides, d.slides.length - 1);
      const own: Own = states[i]!, replay = replayOf(stepOf(s) as Replay['step'], states[i - 1]);
      if (!replay) continue;
      const keys = trailKeys(tool as never) as readonly string[], ownTrail: Trail | undefined = (own as { trail?: Trail }).trail;
      assert.ok(ownTrail?.length, `${id}/${s.id}: the slide's own run has no trail`);
      for (const o of opts) {
        const at = `${id}/${s.id} "${o.label}"`;
        const got: Picked = (await variantStateOf(nodeSeq, new Map<string, Promise<Picked>>(), { slideKey: `${id}/${s.id}`, replay }, o, own, undefined))!;
        if (o.own) { assert.equal(got.state, null, `${at}: the slide's own button keeps the slide's own state`); continue; }
        const st = got.state!, trail = st.trail as Trail | undefined;
        assert.ok(trail?.length, `${at}: the chart gets no run of its own`);
        const last = trail!.at(-1)!;
        keys.forEach((k, j) => {
          const want = st.fp[k], v = last[j + 1];
          if (typeof want !== 'number' || typeof v !== 'number') return;
          assert.ok(Math.abs(v - want) <= Math.max(0.05, Math.abs(want) * 0.03), `${at}: the chart ends at ${k} ${v.toFixed(2)}, the words print ${want.toFixed(2)}`);
        });
        pressed++;
      }
    }
  }
  console.log(`pressed ${pressed}`);
  assert.ok(pressed >= 1, `${pressed} buttons pressed (Albumin 4's "No albumin" at least)`);
});
