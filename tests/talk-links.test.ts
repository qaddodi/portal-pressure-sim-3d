// Another talk is named in a slide's words only through {talk:id} (src/decks/talk-links.ts), which prints that talk's title from the menu: a talk that is renamed, merged or retired can never
// leave a slide pointing at a talk that does not exist (review 3 Dec, 04-slides F1 / X5: "the Doppler after TIPS talk", "the TIPS and shunts talk", "the Acute variceal bleeding talk").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import { SAY_CORE } from '../src/decks/say/core.ts';
import { SAY_MORE } from '../src/decks/say/more.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { expandTalkText, talkTitle } from '../src/decks/talk-links.ts';

/** Words before "talk" that do not name another talk ("this talk", "the rest of the talk", "a talk"). */
const GENERIC = new Set(['this', 'that', 'the', 'a', 'each', 'every', 'same', 'whole', 'own', 'next', 'one', 'its', 'any', 'her', 'his', 'their', 'built-in', 'lazy']);
/** Keys whose strings are settings, not words (a tool's `range: 'talk'`). */
const NOT_WORDS = new Set(['range', 'id', 'kind', 'preset']);

function strings(v: unknown, path: string, out: [string, string][]): void {
  if (typeof v === 'string') { out.push([path, v]); return; }
  if (Array.isArray(v)) { v.forEach((x, i) => strings(x, `${path}[${i}]`, out)); return; }
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!NOT_WORDS.has(k)) strings(x, `${path}.${k}`, out);
}

/** Every place a string names a talk in its own words instead of through the token: "the Carvedilol talk", "the variceal bleeding talk". A token prints the title in quotes (“…” talk). */
export function strayTalkNames(s: string): string[] {
  const bad: string[] = [];
  for (const m of s.matchAll(/(\S+)\s+talks?\b(?!\s+to\b)/g)) {
    const before = m[1]!;
    if (before.endsWith('”')) continue;
    if (GENERIC.has(before.toLowerCase().replace(/[^\w-]/g, ''))) continue;
    bad.push(s.slice(Math.max(0, (m.index ?? 0) - 40), (m.index ?? 0) + m[0].length));
  }
  return bad;
}

test('the token prints the menu title in quotes, and an id that is no talk fails at load', () => {
  assert.equal(expandTalkText('the {talk:tips-doppler} talk'), `the “${talkTitle('tips-doppler')}” talk`);
  assert.throws(() => expandTalkText('the {talk:tips-and-shunts} talk'), /names no talk/);
  assert.equal(expandTalkText('no token here'), 'no token here');
});

test('the menu titles the token prints are each talk\'s own title', async () => {
  for (const id of SOURCE_IDS) {
    const d = await loadSource(id);
    assert.equal(talkTitle(id), d.title, `${id}: the menu says "${talkTitle(id)}", the talk says "${d.title}"`);
  }
  assert.equal((UI.decks as readonly unknown[]).length, SOURCE_IDS.length);
});

test('no slide, note, question or say line names another talk except through {talk:id}', async () => {
  const bad: string[] = [];
  for (const id of SOURCE_IDS) {
    const out: [string, string][] = [];
    strings(await loadSource(id), id, out);
    strings((SAY_CORE as Record<string, unknown>)[id], `say:${id}`, out);
    strings((SAY_MORE as Record<string, unknown>)[id], `say:${id}`, out);
    for (const [p, s] of out) {
      assert.ok(!s.includes('{talk:'), `${p}: a talk token was not filled in`);
      for (const b of strayTalkNames(s)) bad.push(`${p}: …${b}`);
    }
  }
  assert.deepEqual(bad, [], 'name another talk as {talk:id}, so its title is the menu\'s');
});

test('the stray-name check itself: catches a talk named in words, passes the token and generic uses', () => {
  assert.deepEqual(strayTalkNames('as in the “Ascites: why it forms” talk.'), []);
  assert.deepEqual(strayTalkNames('the rest of this talk, and the whole talk'), []);
  assert.deepEqual(strayTalkNames('the sinusoids no longer talk to each other'), []);
  assert.equal(strayTalkNames('the Carvedilol talk walks through it').length, 1);
  assert.equal(strayTalkNames('(the variceal bleeding talk shows it)').length, 1);
});
