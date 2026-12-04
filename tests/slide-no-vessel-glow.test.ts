// A slide never lights a vessel with a halo (owner ruling Q14, 3 Dec 2026; docs/approved/organ-glow.md): a vessel its `glow`, `glowSeq` or spotlight names is named
// (its flow marks, its label, the step numbers call it out), and the organ glow (a slide's organ in `glow`, `lapseGlow`) is the one glow a slide keeps. Every slide of every talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AG_IDS, loadAgDeck } from '../src/decks/ag/index.ts';
import { RW_IDS } from '../src/decks/rw/copied/index.ts';
import { HP_IDS, loadHpDeck } from '../src/decks/hp/index.ts';
import type { CopiedDeck } from '../src/decks/hp/types.ts';
import { loadSource } from '../src/decks/source.ts';
import { figurePlan, calloutStation, askedVessels } from '../src/ui/deck/figure-plan.ts';
import { figureCalls } from '../src/ui/deck/figure-calls.ts';
import { NETWORK_BY_ID } from '../src/scene/vessels/network.ts';
import { ORGAN_STYLE } from '../src/scene/organs/layer.ts';

const decks: CopiedDeck[] = [];
for (const id of AG_IDS) decks.push((await loadAgDeck(id)) as unknown as CopiedDeck);
for (const id of RW_IDS) decks.push((await loadSource(id)) as unknown as CopiedDeck);
for (const id of HP_IDS) decks.push(await loadHpDeck(id));

test('no slide of any talk lights a vessel with the glow; the vessels it names are named, and only organs glow', () => {
  let slides = 0, namedSlides = 0;
  for (const d of decks) for (const s of d.slides) {
    slides++;
    const p = figurePlan(s), c = figureCalls(p, {});
    const at = `${d.id}/${s.id}`;
    assert.deepEqual(c.marked, [], `${at}: vessels lit with the glow`);
    for (const o of c.pins) assert.ok(o in ORGAN_STYLE && !NETWORK_BY_ID.has(o), `${at}: ${o} glows and is not an organ`);
    const named = new Set(c.named.map((g) => g.id));
    for (const g of p.glow) if (NETWORK_BY_ID.has(g.id)) assert.ok(named.has(g.id), `${at}: glow vessel ${g.id} is not named`);
    for (const e of p.spot?.edges ?? []) if (NETWORK_BY_ID.has(e)) assert.ok(named.has(e), `${at}: spotlight vessel ${e} is not named`);
    if (named.size) namedSlides++;
  }
  assert.ok(slides > 500 && namedSlides > 80, `${slides} slides, ${namedSlides} name vessels`);
});

// ...and each vessel a slide used to light is called out instead (the coordinator's check of ruling Q14, 4 Dec): its station's label shows, or a card (a mark, a step number,
// a name card) stands on it.
test('every vessel a slide names by its glow or spotlight is called out: its label shows or a card stands on it', () => {
  const hostOf = (e: string): string => NETWORK_BY_ID.get(e)?.host ?? e;
  let called = 0;
  for (const d of decks) for (const s of d.slides) {
    const p = figurePlan(s), c = figureCalls(p, {}), at = `${d.id}/${s.id}`;
    const carded = new Set(c.cards.flatMap((k) => ('edges' in k.anchor && k.anchor.edges ? k.anchor.edges : 'edge' in k.anchor && k.anchor.edge ? [k.anchor.edge] : []).map(hostOf)));
    const marked = new Set(p.marks.flatMap((m) => m.edges.map(hostOf)));
    // (a numbered step calls out every vessel of its entry: figure-calls.ts stands the number at the entry's first vessel, or between a group's)
    const stepped = new Set((p.steps ?? []).flatMap((st) => st.ids ?? p.glow.filter((g) => g.at === st.at).map((g) => g.id)).map(hostOf));
    // (the slide's own glow and spotlight: a term's vessels are its term's station's, which the line names)
    const own = [...askedVessels(s.glow), ...(p.spot?.edges ?? [])];
    for (const g of c.named.filter((x) => own.includes(x.id))) {
      const h = hostOf(g.id), st = calloutStation(g.id);
      assert.ok((st && p.labels.includes(st)) || carded.has(h) || marked.has(h) || stepped.has(h), `${at}: ${g.id} is named but nothing calls it out`);
      called++;
    }
  }
  assert.ok(called >= 20, `${called} vessels called out`);
});
