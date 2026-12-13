// A compare button that makes a patient from nothing (Portal vein thrombosis, Cirrhosis, Budd–Chiari on the Ascites "Where the pressure is" slide) is read from its talk's baked file, not worked out on
// the second engine on the learner's first visit. 13 Dec, capture 5ee9e342: the first press on that slide spent 10 s in the capture's ui phase (host-press.ts warmFirst waits for every button of the slide);
// Cirrhosis takes 12 s and Budd–Chiari 17 s in node, and only the questions' patients were in the file. The key the bank reads (fresh-bank.ts) is the one the file must hold, for every button of every talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource, SOURCE_IDS } from '../src/decks/source.ts';
import { controlsOf } from '../src/decks/controls.ts';
import { buttonStartsOf, patientsOfDeck, startsOfDeck } from '../src/decks/hp/answer-hold.ts';
import { variantStateOf } from '../src/ui/talk/variant-state.ts';
import { isFresh } from '../src/ui/talk/fresh-bank.ts';
import { startKey } from '../src/ui/charts/baked/starts.ts';

type Step = { preset?: string; params?: unknown; days?: number; relax?: unknown; presetDays?: number };

test('every button that makes a patient from nothing has it in its own talk\'s file', async () => {
  let buttons = 0, baked = 0, notBakeable = 0;
  for (const id of SOURCE_IDS) {
    const d = await loadSource(id);
    const have = new Set(patientsOfDeck(d.slides as never).map((n) => startKey(n.preset, n.days)));
    const want = new Set<string>();
    for (const s of d.slides) {
      const opts = controlsOf(s as never)?.compare?.opts ?? [];
      for (const o of opts) {
        if (o.how === 'lens' || o.how === 'unit' || o.gate || o.tool || !o.preset) continue;
        buttons++;
        // (the step the page asks the second engine for: variant-state.ts, one function for the app and this test)
        const steps: Step[][] = [];
        await variantStateOf(async (st) => { steps.push(st as Step[]); return [{ snap: 1, fp: {}, params: {} }]; }, new Map(), { slideKey: `${id}/${s.id}` }, o, undefined, undefined);
        const step = steps[0]?.[0];
        assert.ok(step?.preset === o.preset, `${id}/${s.id} "${o.label}": no patient step was asked for`);
        // (the bank's own test of what the file can hold: fresh-bank.ts)
        if (isFresh(steps[0]!) && !step.params && !step.days && !(step as { relax?: unknown }).relax) {
          baked++;
          const k = startKey(step.preset!, step.presetDays);
          want.add(k);
          assert.ok(have.has(k), `${id}/${s.id} "${o.label}": ${k} is not in the talk's file, so its first press works the patient out live`);
        } else notBakeable++;
      }
    }
    // (and nothing is baked that no question or button asks for)
    const asked = new Set([...startsOfDeck(d.slides as never).map((n) => startKey(n.preset, n.days)), ...want]);
    for (const k of have) assert.ok(asked.has(k), `${id}: ${k} is baked and nothing asks for it`);
    assert.deepEqual(d.slides.flatMap((s) => buttonStartsOf(s as never)).map((n) => startKey(n.preset, n.days)).filter((k) => !want.has(k)), [], `${id}: a button start the page would not read from the file`);
  }
  assert.ok(buttons >= 20 && baked >= 20, `${buttons} preset buttons, ${baked} baked, ${notBakeable} worked out from their own state`);
});
