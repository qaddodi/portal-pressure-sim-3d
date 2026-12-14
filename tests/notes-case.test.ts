// The case on paper (design lead ruling A2, 14 Dec 2026): in full ink, a hairline above and below, a small capital kicker ("Case", "Question", "Your turn") over it, no box.
// It printed in the second ink, which read as a caption under the figure. The kicker comes from the style (data-kick), so the case's own words stay its words alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin, builtinDecks, lazyDecks } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';

const rulesFor = (css: string, sel: RegExp): string[] => [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => sel.test(m[1]!)).map((m) => m[2]!);

test('every talk\'s printed case carries its kicker, its words unchanged', async () => {
  const ids = [...new Set([...builtinDecks().map((x) => x.id), ...lazyDecks().map((x) => x.id)])];
  let cases = 0;
  const bad: string[] = [];
  for (const id of ids) {
    const d = (await loadBuiltin(id))!;
    const html = handoutHTML(d, []);
    for (const m of html.matchAll(/<p class="case"([^>]*)>([\s\S]*?)<\/p>/g)) {
      cases++;
      if (!/data-kick="(Case|Question|Your turn)"/.test(m[1]!)) bad.push(`${id}: no kicker on "${m[2]!.slice(0, 50)}"`);
      if (/^(Case|Question|Your turn)\b/.test(m[2]!)) bad.push(`${id}: the kicker typed into the words "${m[2]!.slice(0, 50)}"`);
    }
  }
  assert.ok(cases > 20, `most talks print a case (${cases})`);
  assert.deepEqual(bad, []);
});

test('the printed case is in full ink between two hairlines, its kicker over it, with no box', async () => {
  const d = (await loadBuiltin('sites'))!;
  const css = [...handoutHTML(d, []).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  const own = rulesFor(css, /\.full[^,{]*\.screen \.case\s*$/).join(';');
  assert.match(own, /color:\s*var\(--ink\)/, 'full ink, never the second ink');
  assert.match(own, /border-top:\s*\.5pt solid/, 'a hairline above');
  assert.match(own, /border-bottom:\s*\.5pt solid/, 'a hairline below');
  assert.doesNotMatch(own, /background|border-radius|border-(left|right)/, 'no box');
  const kick = rulesFor(css, /\.full[^,{]*\.screen \.case\[data-kick\]::before/).join(';');
  assert.match(kick, /content:\s*attr\(data-kick\)/);
  assert.match(kick, /text-transform:\s*uppercase/, 'small capitals, as every kicker of the notes');
});
