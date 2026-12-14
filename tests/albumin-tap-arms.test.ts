// The two next-day buttons of a paracentesis slide (Ascites "lvp", Albumin "tap"): albumin given with the tap prevents post-paracentesis circulatory dysfunction (a rise in renin and a fall in
// sodium and kidney function, Gines 1988 PMID 3360270, Gines 1996 PMID 8831595); it does not stop the belly refilling, which the sodium the kidney keeps sets (owner, 14 Dec 2026). So a day
// on the belly is the same in both arms and the arms differ in renin and urine sodium, and no slide's words say albumin slows the refilling. The arms are run as the page runs a button
// (decks/hp/numbers chainOf, the slide's step with the action patched and one day), on the pinned engine, so the engine's day step (hales-engine PR 101) is under test too.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { chainOf } from '../src/decks/hp/numbers.ts';
import { loadAgDeck } from '../src/decks/ag/index.ts';
import type { CopiedDeck } from '../src/decks/hp/types.ts';

type S = Record<string, any>;   // eslint-disable-line @typescript-eslint/no-explicit-any
const SLIDES: [string, string][] = [['ascites', 'lvp'], ['albumin', 'tap']];

/** The slide's fingerprint a day after its tap given or not given albumin, run as the compare button runs it. */
async function arm(deck: CopiedDeck, slideId: string, albumin: boolean): Promise<S> {
  const slides = deck.slides as unknown as S[], idx = slides.findIndex((s) => s.id === slideId), chain = chainOf(slides as never);
  const own = chain[idx + 1] as S;
  const step = { ...own, action: { ...own.action, albumin }, days: 1 };
  const fps: S[] = [];
  const core = createCore((m: { type: string; i?: number; fp?: S }) => { if (m.type === 'seqStep') fps[m.i!] = m.fp!; });
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps: [...chain.slice(0, idx + 1), step], reqId: 1 });
  core.dispose();
  return fps[fps.length - 1]!;
}

for (const [deckId, slideId] of SLIDES) {
  test(`${deckId}/${slideId}: a day after the tap the belly is the same with and without albumin; renin and urine sodium carry the difference`, async () => {
    const deck = await loadAgDeck(deckId as never) as unknown as CopiedDeck;
    const no = await arm(deck, slideId, false), yes = await arm(deck, slideId, true);
    const where = `${deckId}/${slideId}`;
    assert.ok(no.asc > 300 && yes.asc > 300, `${where}: the belly has begun to refill either way (${no.asc.toFixed(0)} mL without, ${yes.asc.toFixed(0)} mL with)`);
    assert.ok(Math.abs(no.asc - yes.asc) / Math.max(no.asc, yes.asc) < 0.25, `${where}: the belly is the same in both arms (${no.asc.toFixed(0)} mL without, ${yes.asc.toFixed(0)} mL with)`);
    assert.ok(no.renin > yes.renin * 1.3, `${where}: renin is higher without albumin (${no.renin.toFixed(2)} against ${yes.renin.toFixed(2)})`);
    assert.ok(no.una < yes.una * 0.75, `${where}: urine sodium is lower without albumin (${no.una.toFixed(0)} against ${yes.una.toFixed(0)})`);
    // the buttons' own lines print the tile's belly, so the two arms read the same figure on the slide
    const s = (deck.slides as unknown as S[]).find((x) => x.id === slideId)!, lines = (s.compare as S[]).filter((b) => b.days).map((b) => String(b.line));
    assert.equal(lines.length, 2, `${where}: the two next-day buttons`);
    for (const l of lines) assert.match(l, /\{asc\}/, `${where}: "${l}" says the ascites`);
    assert.ok((s.tiles as string[]).includes('asc') && (s.tiles as string[]).includes('renin') && (s.tiles as string[]).includes('una'), `${where}: the card carries the belly, renin and urine sodium`);
  });
}

test('no slide, note or answer in the albumin and ascites talks says albumin slows or speeds the refilling of the belly', async () => {
  const claim = /(faster|slower|quicker) (re)?accumulation|reaccumulates? (more )?(slowly|quickly|faster)|(re)?accumulates? (more )?(slowly|quickly)/i;
  for (const id of ['ascites', 'albumin']) {
    const deck = await loadAgDeck(id as never) as unknown as { slides: S[] };
    for (const s of deck.slides) {
      const text = [s.kicker, s.title, s.line, s.notes, ...(Array.isArray(s.ask) ? s.ask : []), ...((s.compare as S[] | undefined) ?? []).map((b) => b.line)].filter((x) => typeof x === 'string').join(' \n ');
      if (!/albumin/i.test(text)) continue;
      assert.doesNotMatch(text, claim, `${id}/${s.id}: ${text.match(claim)?.[0]}`);
    }
  }
});
