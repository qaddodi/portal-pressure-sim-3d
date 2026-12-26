// A reading inside a sentence is a number with its unit, never a tile's word (review 3 Dec, 12-language L-01: "The HVPG falls to Use the PSG", tips-candidacy 9; "the varix reaches under 2.5 mm",
// prehepatic 2). tokens.ts prints a reading in prose ('prose') apart from a tile ('tile'), and every slide's words are expanded here in every state they are shown in: the slide's own and
// each compare button's (worked out in node with the function the page presses with, debug/export/lecture.ts buttonStates), the way the card, the notes and the lecture export print them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import { toDeck } from '../src/decks/hp/deck.ts';
import { trustBaked } from '../src/ui/charts/baked/store.ts';
import { nodeEngine } from '../src/ui/charts/baked/make.ts';
import { chainOf, sequencer, type StepResult } from '../src/decks/hp/numbers.ts';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { deckResults } from '../src/ui/debug/export/lecture.ts';
import { pressedStates } from './button-states-memo.ts';
import { tokensOf, valueText, proseGoneWord, PROSE_BESIDE_STENT, PROSE_NOT_MEASURABLE, type Fp } from '../src/ui/text/tokens.ts';
import { readingGoneWord, PSG, HV_READINGS } from '../src/engine/hv-flag.ts';
import { varixFloorRunning } from '../src/ui/cuts.ts';
import { lineText } from '../src/ui/deck/line-text.ts';
import type { CopiedDeck } from '../src/decks/hp/types.ts';

type Any = any;

/** A verb before a floored varix that says it grew: "reaches under 2.5 mm" states the opposite of growth. */
const GROWS = /\b(reach(es|ed)?|ris(es|en)|rose|grows?|grew|enlarges?|increases?|swells?)( to)?\s*$/i;
/** Words before a blocked-vein reading that read as a sentence: "the HVPG is not measurable". */
const STATES = /\b(is|was|are|were|stays|remains)\s*$/i;

/** The readings a sentence can lose to a tile's word: the ones taken through the hepatic vein, and the varices (their floor). A button whose words carry none is not worked out. */
const ASKS = new Set([...HV_READINGS, 'varix', 'gv']);
const asks = (line: string): boolean => tokensOf(line).some(({ token }) => token.kind === 'value' && ASKS.has(token.key)) || FROM_TO.test(line) || MOVES_TO.test(line);

/** A verb of change, by its sign: a sentence that says a reading falls must print it lower, and one that says it rises, higher (review 4 Dec W-07: "Sinusoidal flow falls from 71% to 71%"). */
const DOWN = /\b(falls?|fell|fallen|drops?|dropped|lowers?|lowered|decreases?|decreased|reduces?|reduced|declines?|declined|shrinks?|shrank|eases?)\b/i;
const UP = /\b(rises?|rose|risen|climbs?|climbed|increases?|increased|lifts?|lifted|raises?|raised|improves?|improved|grows?|grew|enlarges?|enlarged)\b/i;
const FROM_TO = /from \{[^}]+\} to \{[^}]+\}/;
/** The readings a bare "falls to {x}" is held to: the liver's blood flow and the shunted share, whose words the 4 Dec liver-flow ruling rewrote (total flow; the artery buffers). Other
 *  readings' "to {x}" compare with a state other than the slide before (health, a slide further back) and are left to the "from {a} to {b}" check. */
const MOVES_KEYS = new Set(['liver', 'shunt']);
/** A verb of change and the reading it moves to in one clause: "falls to {liver}". */
const MOVES_TO = new RegExp(`(?:${DOWN.source}|${UP.source})[^.;:{}]{0,60}?\\b(?:to|by) \\{`, 'i');
/** The number a reading prints (its first number: "107/60 (76) mmHg" is 107, "71%" is 71). */
const printed = (t: string): number | null => { const m = /−?\d+(?:,\d{3})*(?:\.\d+)?/.exec(t); return m ? Number(m[0].replace('−', '-').replace(/,/g, '')) : null; };

/** Every "VERB … from {a} to {b}" in `text` whose printed numbers do not move the way the verb says, in the state `fp`. */
export function signFaults(text: string, fp: Fp | null, fpAt: (id: string) => Fp | null, before: Fp | null = null): string[] {
  const bad: string[] = [];
  // "VERB to {x}" with no "from": the reading moves from the state shown before (the slide's delta, the slide before, or for a button the slide it is pressed on; review 4 Dec W-08, W-45:
  // "sinusoidal flow falls to 69%" where the total liver flow held)
  if (before) for (const m of text.matchAll(/([^.;:{}]{0,60}?)\b(?:only |slightly |further |back )?(?:to|by) \{([^}@]+)\}/g)) {
    const verb = m[1]!, down = DOWN.test(verb), up = UP.test(verb);
    if (down === up || /\bfrom \{/.test(verb)) continue;
    const t = tokensOf(`{${m[2]}}`)[0]?.token;
    if (!t || t.kind !== 'value' || !MOVES_KEYS.has(t.key)) continue;
    const [a, b] = [printed(valueText(t.key, before, t.whole, 'prose', !!t.mean)), printed(valueText(t.key, fp, t.whole, 'prose', !!t.mean))];
    if (a == null || b == null) continue;
    if (a === b || (down && b > a) || (up && b < a)) bad.push(`"${m[0].trim()}" moves ${a} to ${b}`);
  }
  for (const m of text.matchAll(/([^.;:{}]{0,80}?)\bfrom \{([^}]+)\} to \{([^}]+)\}/g)) {
    const verb = m[1]!, down = DOWN.test(verb), up = UP.test(verb);
    if (down === up) continue;
    const [ta, tb] = [m[2]!, m[3]!].map((b) => tokensOf(`{${b}}`)[0]!.token);
    if (ta!.kind !== 'value' || tb!.kind !== 'value') continue;
    const at = (t: typeof ta) => (t.kind === 'value' ? valueText(t.key, t.at ? fpAt(t.at) : fp, t.whole, 'prose', !!t.mean) : '');
    const [a, b] = [printed(at(ta)), printed(at(tb))];
    if (a == null || b == null) continue;
    if (a === b || (down && b > a) || (up && b < a)) bad.push(`"${m[0].trim()}" prints ${at(ta)} to ${at(tb)}`);
  }
  return bad;
}

/** The deck's chain results: the baked ones, else the chain worked out here (a fresh container before its bake). */
async function resultsOf(copied: CopiedDeck): Promise<(StepResult | undefined)[]> {
  trustBaked(copied);
  const baked = deckResults(copied);
  if (baked) return baked;
  const seq = sequencer(1), steps = chainOf(copied.slides), out: (StepResult | undefined)[] = [];
  const core = createCore((m: Any) => { seq.message(m); if (m.type === 'seqStep' && m.i >= 1) out[m.i - 1] = seq.results[m.i]; });
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps, reqId: 1 });
  core.dispose();
  await seq.done;
  return out;
}

/** Every reading in `text` that would print a tile's word, or a floor after a verb of growth, in the state `fp` (and `fpAt` for a reading at another slide). */
export function proseFaults(text: string, fp: Fp | null, fpAt: (id: string) => Fp | null): string[] {
  const bad: string[] = [];
  let at = 0;
  for (const { raw, token } of tokensOf(text)) {
    const i = text.indexOf(raw, at);
    at = i + raw.length;
    if (token.kind !== 'value') continue;
    const f = token.at ? fpAt(token.at) : fp;
    const before = text.slice(Math.max(0, i - 40), i);
    const gone = proseGoneWord(token.key, f);
    if (gone === PROSE_BESIDE_STENT) bad.push(`${raw} beside a stent ("…${before}${raw}")`);
    else if (gone === PROSE_NOT_MEASURABLE && !STATES.test(before)) bad.push(`${raw} not measurable ("…${before}${raw}")`);
    const v = f?.[token.key];
    if (varixFloorRunning(token.key, typeof v === 'number' ? v : null) && GROWS.test(before)) bad.push(`${raw} under the varix floor after a verb of growth ("…${before}${raw}")`);
  }
  return bad;
}


import { ensureChartsBaked } from './baked-decks.ts';
ensureChartsBaked();

test('a reading in prose never prints a tile\'s word; a tile still does', () => {
  const stent = { hvpg: 9, ppg: 8, tipsFlow: 1.2 }, blocked = { hvpg: 0.3, hvpgValid: false };
  assert.equal(valueText('hvpg', stent), readingGoneWord('hvpg', stent));
  assert.equal(valueText('hvpg', stent), PSG.instead);
  for (const f of [stent, blocked]) {
    const p = valueText('hvpg', f, false, 'prose');
    assert.notEqual(p, readingGoneWord('hvpg', f));
    assert.equal(p, p.toLowerCase(), 'no capital inside a sentence');
    assert.ok(!/use the/i.test(p), 'no instruction inside a sentence');
  }
  assert.equal(lineText('The HVPG is {hvpg}.', blocked).replace(/\u00a0/g, ' '), `The HVPG is ${PROSE_NOT_MEASURABLE}.`);
  assert.deepEqual(proseFaults('The HVPG falls to {hvpg}.', stent, () => null).length, 1);
  assert.deepEqual(proseFaults('The HVPG is {hvpg}.', blocked, () => null), []);
  assert.deepEqual(proseFaults('the varix reaches {varix}', { varix: 2 }, () => null).length, 1);
  assert.deepEqual(proseFaults('the varix falls to {varix}', { varix: 2 }, () => null), []);
});

test('every slide\'s words, notes and question, and every compare button\'s words, read as sentences in every state they are shown in', async () => {
  const eng = nodeEngine(), bad: string[] = [];
  let texts = 0;
  try {
    for (const id of SOURCE_IDS) {
      const copied = await loadSource(id), deck = toDeck(copied as never);
      const results = await resultsOf(copied);
      const fps = results.map((r) => (r?.fp ?? null) as Fp | null);
      const byId = new Map(deck.slides.map((s, i) => [s.id, i]));
      const fpAt = (sid: string): Fp | null => fps[byId.get(sid) ?? -1] ?? null;
      const check = (where: string, text: string | undefined, fp: Fp | null, before: Fp | null = null) => {
        if (text) texts++;
        if (text) for (const b of [...proseFaults(text, fp, fpAt), ...signFaults(text, fp, fpAt, before)]) bad.push(`${id}/${where}: ${b}`);
      };
      const buttons = await pressedStates(deck, copied, results, eng.sequence, asks);
      deck.slides.forEach((s, i) => {
        const fp = fps[i] ?? null, cs = copied.slides[i] as { delta?: unknown; preset?: unknown; tool?: { delta?: unknown } } | undefined;
        // (the state the slide's change is read against: its delta or its tool's (TIPS Doppler backup reads against the patent stent, mpv), else the slide before when the patient is the same one)
        const delta = cs?.delta ?? cs?.tool?.delta;
        const before = typeof delta === 'string' ? fpAt(delta) : i > 0 && !cs?.preset ? fps[i - 1] ?? null : null;
        for (const [k, t] of [['line', s.line], ['notes', s.notes]] as const) check(`${s.id} ${k}`, t, fp, before);
        for (const [k, t] of [['lineAhead', s.lineAhead], ['caseQ', s.caseQ], ['ask', s.ask?.[0]], ['answer', s.ask?.[1]]] as const) check(`${s.id} ${k}`, t, fp);
        for (const x of s.sides ?? []) check(`${s.id} side ${x.who}`, x.text, fp);
        for (const b of buttons[s.id] ?? []) if (b.fp) check(`${s.id} after "${b.label}"`, b.line, b.fp, before);
      });
      const last = fps[fps.length - 1] ?? null;
      deck.checks.forEach(([q, a], n) => { check(`check ${n + 1}`, q, last); check(`check ${n + 1} answer`, a, last); });
    }
  } finally { eng.dispose(); }
  assert.ok(texts > 2300, `${texts} texts read`);
  assert.deepEqual(bad, [], 'write the reading the sentence means (the PSG after a stent: {ppg}), or words that read with the state');
});
