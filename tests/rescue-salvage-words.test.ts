// Rescue and salvage TIPS mean one thing in every talk (owner pick A, 13 Dec 2026, from the outside review's question 4).
//   Salvage: bleeding that drugs and endoscopy do not control, or that returns within 5 days (Baveno VIII 5.16 treatment failure, 5.36, 5.37).
//   Rescue:  a later rebleed despite carvedilol and banding (Baveno VIII 4.13, the failure of secondary prophylaxis).
// AASLD 2024 statement 35 calls even an early rebleed a rescue; the talks keep the Baveno VIII meaning, and say so in the notes where both words are taught.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AG_LOADERS } from '../src/decks/ag/raw.ts';
import { HP_LOADERS } from '../src/decks/hp/raw.ts';
import { RW_LOADERS } from '../src/decks/rw/copied/index.ts';
import { NW_LOADERS } from '../src/decks/nw/raw.ts';
import { SAY } from '../src/decks/say/index.ts';

const LOADERS: Record<string, () => Promise<unknown>> = { ...AG_LOADERS, ...HP_LOADERS, ...RW_LOADERS, ...NW_LOADERS };
const strings = (v: unknown, out: string[] = []): string[] => {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => strings(x, out));
  return out;
};
const slide = async (talk: string, id: string): Promise<unknown> => {
  const deck = (await LOADERS[talk]!()) as { slides: { id: string }[] };
  const s = deck.slides.find((x) => x.id === id);
  assert.ok(s, `${talk}/${id} exists`);
  return s;
};

test('the day-3 rebleed is a salvage TIPS on every slide and say line that shows it', async () => {
  for (const [talk, id] of [['variceal-bleed', 'rescue'], ['bleed-72h', 'salvage']] as const) {
    const s = (await slide(talk, id)) as { title?: string; line?: string; ask?: string[]; kicker?: string };
    const shown = [s.title, s.line, s.kicker, ...(s.ask ?? [])].filter(Boolean).join(' ');
    assert.match(shown, /salvage/i, `${talk}/${id} names the salvage TIPS`);
    // (bleed-72h says outright that a rescue TIPS is another thing, and the ask answers with salvage)
    assert.doesNotMatch((s.ask ?? []).join(' '), /rescue TIPS/i, `${talk}/${id}: the answer is not a rescue TIPS`);
  }
  assert.match(SAY['variceal-bleed']!.rescue!, /salvage/i, 'the say line for the day-3 slide says salvage');
  assert.doesNotMatch(SAY['variceal-bleed']!.rescue!, /rescue/i, 'and not rescue');
});

test('wherever a string tells rescue from salvage, it keeps the rescue for the later rebleed', async () => {
  const wrong: string[] = [];
  const all: string[] = [];
  for (const load of Object.values(LOADERS)) strings(await load(), all);
  strings(SAY, all);
  for (const s of all) {
    if (!/\brescue\b/i.test(s) || !/\bsalvage\b/i.test(s) || !/rebleed|bleeding that|returns/i.test(s) || /the trial called it rescue|gastropathy/.test(s)) continue;
    // a sentence teaching both words must say what separates them: the rescue comes later, or the salvage is the early failure
    if (!/\blater\b|within 5 days|returns within|early rebleed|uncontrolled/i.test(s)) wrong.push(s.slice(0, 160));
  }
  assert.deepEqual(wrong, [], 'a string names rescue and salvage together without saying which is the later rebleed');
});
