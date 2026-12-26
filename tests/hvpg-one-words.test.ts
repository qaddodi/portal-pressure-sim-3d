// The HVPG deck's first four slides keep their named camera shots, but their words are the one copy every deck reads (hp/data/hvpg.ts, with the reviewers' edits), never a second copy
// that an edit can miss: the wedge slide's "in triplicate" sentence (reviewer, 24 Nov) reached only that copy, and the slide read the old text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HVPG_DECK } from '../src/decks/hvpg.ts';
import { DECK as HVPG_BASE } from '../src/decks/hp/data/hvpg.ts';
import { SLIDE_LIMITS, withLimits } from '../src/decks/overlay/limits.ts';

const WORDS = ['kicker', 'title', 'line', 'notes', 'caveat', 'cite', 'vignette'] as const;

test('every slide of the HVPG deck says what the one copy says, the slice\'s four included', () => {
  assert.equal(HVPG_DECK.slides.length, HVPG_BASE.slides.length);
  for (const s of HVPG_DECK.slides) {
    const c = HVPG_BASE.slides.find((x) => x.id === s.id)!;
    // (a model limit is one more sentence laid on the copy's caveat when the deck loads: overlay/limits.ts)
    const lim = SLIDE_LIMITS[`hvpg/${s.id}`], base = c as Record<string, unknown>;
    const copy = (k: string) => (k === 'caveat' && lim ? withLimits(c.caveat, lim) : base[k] ?? null);
    for (const k of WORDS) assert.equal((s as unknown as Record<string, unknown>)[k] ?? null, copy(k), `${s.id}.${k}`);
  }
  const wedge = HVPG_DECK.slides.find((s) => s.id === 'wedge')!;
  assert.match(wedge.line ?? '', /in triplicate/);
});

// (card 17, 4 Dec: the talk is written once. The slice's own copy of its four slides, held nothing the deck did not, field for field, and is gone)
test('the HVPG talk is written once: no second copy of its slides, and the slice\'s four carry the deck\'s own fields plus their camera plates', async () => {
  const { toDeck } = await import('../src/decks/hp/deck.ts');
  const { withOverlay } = await import('../src/decks/overlay.ts');
  const full = toDeck(withOverlay(HVPG_BASE));
  for (const id of ['route', 'free', 'wedge', 'hvpg']) {
    const s = HVPG_DECK.slides.find((x) => x.id === id) as unknown as Record<string, unknown>;
    const f = full.slides.find((x) => x.id === id) as unknown as Record<string, unknown>;
    assert.ok(s.shot, `${id} keeps its shot`);
    for (const [k, v] of Object.entries(s)) if (k !== 'shot' && k !== 'model') assert.deepEqual(v, f[k], `${id}.${k} is the deck's`);
  }
});
