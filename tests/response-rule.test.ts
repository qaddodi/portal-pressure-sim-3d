// C2 (owner, 27 Nov 2026): the HVPG response is a fall of >=10% in primary prophylaxis (and the acute IV propranolol test) and >=20% (or an HVPG of 12 mmHg or less) after a bleed.
// Every slide with a response tile says which use it is, so the tile, the slide's words and its chart are one rule. Node only.
// 3 Dec (owner, Q12): one rule, >=10% or <=12 mmHg, in every talk. 11 Dec (owner, deck review card 1, "Two rules, each sourced"): Q12 is replaced and C2 returns:
// before any bleed {fact:nsbb.response} (>=10% or <=12 mmHg, Baveno V and VI kept by Baveno VIII), after one {fact:nsbb.response.after-bleed} (>=20% or <=12 mmHg, Feu 1995).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../src/decks/source.ts';
import { RESPONSE_RULE } from '../src/decks/overlay/controls.ts';
import { RESPONSE_CUT } from '../src/ui/cards/ratings.ts';
import { AG_IDS } from '../src/decks/ag/index.ts';
import { HP_IDS } from '../src/decks/hp/index.ts';
import { RW_IDS } from '../src/decks/rw/kit/index.ts';
import { factText } from '../src/clinical/facts.ts';

const BEFORE = factText('nsbb.response'), AFTER = factText('nsbb.response.after-bleed');
const names = (line: string, cut: number): boolean => line.includes(`≥${cut}%`) || (cut === 10 && line.includes(BEFORE)) || (cut === 20 && line.includes(AFTER));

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
  assert.ok(seen.length > 7, `${seen.length} response tiles ruled`);
  assert.deepEqual(seen.sort(), Object.keys(RESPONSE_RULE).sort());
});

test('a slide names the cut its tile applies: the rule before a bleed, the rule after one, or "10%" with its use', async () => {
  for (const [key, rule] of Object.entries(RESPONSE_RULE)) {
    // (Treatment's carvedilol card is judged by the rule its propranolol card has just said, 23 Dec)
    const { line } = await slideOf(key === 'treatment/carv' ? 'treatment/prop' : key);
    const cut = RESPONSE_CUT[rule];
    assert.ok(names(line, cut), `${key} (${rule}) names ≥${cut}%`);
    if (rule === 'primary' && !line.includes(BEFORE)) assert.match(line, /primary prophylaxis|before any bleed/, `${key} says it is the primary rule`);
    if (rule === 'secondary') assert.match(line, /after a bleed/i, `${key} says it is the rule after a bleed`);
    if (rule === 'acute') assert.match(line, /IV propranolol/, `${key} says it is the IV test`);
  }
});

test('two rules (11 Dec): no talk says the response after a bleed is the same as before one, and the 20% rule is said only of a bleed', async () => {
  const bad: string[] = [];
  let twenty = 0;
  for (const id of [...AG_IDS, ...HP_IDS, ...RW_IDS]) {
    const text = JSON.stringify(await loadSource(id));
    const same = /[^."]{0,120}(?:before or after a bleed|after a bleed as before|same rule as in primary|before and after a bleed alike)[^."]{0,80}/gi;
    for (const m of text.matchAll(same)) bad.push(`${id}: ${m[0].trim()}`);
    const cuts = [...text.matchAll(/[^."]{0,120}(?:≥|>=)20%[^."]{0,120}/g)];
    twenty += cuts.length;
    for (const m of cuts) if (/respon/i.test(m[0]) && !/bleed|secondary/i.test(m[0])) bad.push(`${id}: ${m[0].trim()}`);
  }
  assert.ok(twenty > 3, `${twenty} mentions of the 20% cut read`);
  assert.deepEqual(bad, []);
});

test('the treatment talk\'s chart draws the same zone as its tile (a fall of 10%, primary prophylaxis: owner, 28 Nov), so a 13% fall is inside it (30.11)', async () => {
  const s = await slideOf('treatment/relation');
  assert.equal(s.tool?.zone?.fall, RESPONSE_CUT.primary);
  assert.doesNotMatch(s.line, /both within the response zone/);
  assert.ok(names(s.line, 10), 'the line names the rule');
});
