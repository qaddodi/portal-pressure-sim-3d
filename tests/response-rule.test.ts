// C2 (owner, 27 Nov 2026): the HVPG response is a fall of >=10% in primary prophylaxis (and the acute IV propranolol test) and >=20% (or an HVPG of 12 mmHg or less) after a bleed.
// Every slide with a response tile says which use it is, so the tile, the slide's words and its chart are one rule. Node only.
// 3 Dec (Q12) folded the two into one rule; 11 Dec 2026 (his pick) put them back, each with its source: {fact:nsbb.response} is primary prophylaxis (Baveno VIII's table of kept
// statements), {fact:nsbb.response.bleed} is after a bleed (Feu 1995). Both also pass an HVPG of 12 mmHg or less (ui/cards/ratings.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../src/decks/source.ts';
import { RESPONSE_RULE } from '../src/decks/overlay/controls.ts';
import { RESPONSE_CUT } from '../src/ui/cards/ratings.ts';
import { AG_IDS } from '../src/decks/ag/index.ts';
import { HP_IDS } from '../src/decks/hp/index.ts';
import { RW_IDS } from '../src/decks/rw/copied/index.ts';
import { factText } from '../src/clinical/facts.ts';

const ONE_RULE = factText('nsbb.response'), BLEED_RULE = factText('nsbb.response.bleed');
const names = (line: string, cut: number): boolean => line.includes(`≥${cut}%`) || (cut === 10 && line.includes(ONE_RULE)) || (cut === 20 && line.includes(BLEED_RULE));

type Slide = { id: string; line: string; hvpgResp?: unknown; hvpgRule?: keyof typeof RESPONSE_CUT; tool?: { zone?: { fall?: number } } };
const slideOf = async (key: string): Promise<Slide> => {
  const [d, s] = key.split('/');
  const slides = (await loadSource(d!)).slides as unknown as Slide[], at = slides.findIndex((x) => x.id === s);
  // (a slide cut into several, decks/overlay.ts, says its words across them: its line is all of theirs)
  let end = at + 1;
  while (slides[end]?.id === `${s}-${end - at + 1}`) end++;
  return { ...slides[at]!, line: slides.slice(at, end).map((x) => x.line).join(' ') };
};

test('every slide with a response tile is ruled, and its rule is the one in RESPONSE_RULE', async () => {
  const seen: string[] = [];
  for (const id of [...AG_IDS, ...HP_IDS, ...RW_IDS]) {
    for (const s of (await loadSource(id)).slides as unknown as Slide[]) if (s.hvpgResp) {
      // (the parts of a slide cut into several carry its tile and its rule: they are ruled by the first one's key)
      const base = s.id.replace(/-\d+$/, ''), key = `${id}/${RESPONSE_RULE[`${id}/${s.id}`] ? s.id : base}`;
      if (key.endsWith(`/${s.id}`)) seen.push(key);
      assert.equal(s.hvpgRule, RESPONSE_RULE[key], `${id}/${s.id}`);
    }
  }
  assert.deepEqual(seen.sort(), Object.keys(RESPONSE_RULE).sort());
});

test('a slide names the cut its tile applies: the rule of its use, or its percent with the use', async () => {
  for (const [key, rule] of Object.entries(RESPONSE_RULE)) {
    const { line } = await slideOf(key);
    const cut = RESPONSE_CUT[rule];
    assert.ok(names(line, cut), `${key} (${rule}) names ≥${cut}%`);
    if (rule === 'primary' && !line.includes(ONE_RULE)) assert.match(line, /primary prophylaxis|before any bleed/, `${key} says it is the primary rule`);
    if (rule === 'acute') assert.match(line, /IV propranolol/, `${key} says it is the IV test`);
    if (rule === 'bleed') assert.match(line, /after (?:a|the|his|her) bleed|rebleed/i, `${key} says it is the after-a-bleed rule`);
  }
});

// The talks edited for his 11 Dec pick say which rule they mean; the others join this list as their threads land.
const TWO_RULE_TALKS = ['carvedilol', 'variceal-bleed', 'next-bleed', 'ten-years', 'cause-treated', 'masld', 'landmark-trials', 'ncph', 'outflow', 'pregnancy'];
test('his 11 Dec pick: these talks never say one rule serves "before or after a bleed", and the after-a-bleed rule is never the primary one', async () => {
  const bad: string[] = [];
  for (const id of TWO_RULE_TALKS) {
    const text = JSON.stringify(await loadSource(id));
    for (const m of text.matchAll(/[^."]{0,80}(?:before or after (?:a|the) bleed|after a bleed(?:,)? as before one|primary and secondary prophylaxis alike|the same rule (?:as|after|before)|the one response rule)[^."]{0,80}/gi)) bad.push(`${id}: ${m[0].trim()}`);
  }
  assert.deepEqual(bad, []);
});

test('the treatment talk\'s chart draws the same zone as its tile (a fall of 10%, primary prophylaxis: owner, 28 Nov), so a 13% fall is inside it (30.11)', async () => {
  const s = await slideOf('treatment/relation');
  assert.equal(s.tool?.zone?.fall, RESPONSE_CUT.primary);
  assert.doesNotMatch(s.line, /both within the response zone/);
  assert.ok(names(s.line, 10), 'the line names the rule');
});
