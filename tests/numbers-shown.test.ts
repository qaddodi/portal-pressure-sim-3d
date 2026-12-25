// Words that cite a number no instrument shows (external review of capture 3531bdfa, F-D14; owner W14). The rule, held on every slide of every deck: a reading the slide's title or line
// prints from the slide's own state (`{key}`) is on screen with it, as a tile or header reading of the slide's data card, a key reading, or a number its instrument prints large.
// The scan is crude about instruments (a chart, a path or a profile prints its own numbers that the table below does not know), so the slides it cannot clear are a ratchet:
// tests/numbers-shown-exceptions.json lists them, may only shrink (a slide that now shows its number must leave the list, a slide not on it must show every number it cites).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tokensOf } from '../src/ui/text/tokens.ts';
import { tileKeys, shownBy } from '../src/ui/deck/kit/card-tiles.js';
import { copiedDecks } from './helpers-deck-chain.ts';
import { AT_FP } from '../src/ui/charts/profile/layout.generated.js';
import { toolPlane, readKeys } from '../src/ui/charts/plane/model.ts';

/** The readings an instrument prints as numbers of its own, by the instrument's kind (those the review's reading of the pictures confirms; every other kind is judged by its tiles alone). */
const PRINTS: Record<string, readonly string[]> = {
  hvpg: ['hvpg', 'whvp', 'fhvp'], trace: ['pv', 'whvp', 'fhvp', 'hvpg'],
  // (the pressure ladder prints every station's reading, the wedged one at the sinusoid, and its brackets: the HVPG, the PPG and the EUS-PPG; charts/profile/layout.generated.js AT_FP)
  profile: [...Object.values(AT_FP as Record<string, string>), 'hvpg', 'ppg', 'eus'],
};
/** What a plane card prints under its plot (its two readings and the zone: planeReading) and what a path card prints as its chips (path/algos/*: first-visit LSM and platelets, stop-carvedilol LSM and SSM). */
const printedByTool = (tool: { kind?: string; of?: string; plane?: unknown } | undefined): string[] => {
  if (tool?.kind === 'plane') return readKeys(toolPlane(tool as never)!).filter((k) => ['lsm', 'plt', 'hvpg', 'ppg'].includes(k) && [toolPlane(tool as never)!.x.key, toolPlane(tool as never)!.y.key].includes(k));
  if (tool?.kind === 'path') return tool.of === 'first-visit' ? ['lsm', 'plt'] : tool.of === 'stopcarv' ? ['lsm', 'ssm'] : [];
  return [];
};
/** A catheter tracing whose wedge leaks prints the leaking wedge's own WHVP, and the HVPG taken from it while the result stands (hvpg-script.js LOW_SCRIPT, LEAK_SCRIPT). */
const leakPrinted = (s: Record<string, unknown>): string[] => {
  const c = (s.params as { catheter?: { communication?: boolean; beyond?: boolean } } | undefined)?.catheter;
  return (s.tool as { kind?: string } | undefined)?.kind !== 'hvpg' || !c?.communication || c.beyond ? [] : s.cath === 'result' ? ['whvpLeak', 'hvpgLeak'] : ['whvpLeak'];
};
const shownOf = (s: Record<string, unknown>): Set<string> => new Set([
  ...(tileKeys(s, false) as string[]), ...(tileKeys(s, true) as string[]), ...((s.key as string[] | undefined) ?? []), ...(shownBy(s) as string[]),
  ...PRINTS[(s.tool as { kind?: string } | undefined)?.kind ?? ''] ?? [], ...printedByTool(s.tool as never), ...leakPrinted(s),
  // (a trial card with `pressure` draws the HVPG scale and prints the slide's HVPG and the one before it: charts/trial pressureLayout, 29 Nov)
  ...((s.tool as { kind?: string; pressure?: boolean } | undefined)?.kind === 'trial' && (s.tool as { pressure?: boolean }).pressure ? ['hvpg'] : []),
]);

test('every reading a slide\'s title or line cites from its own state is shown with it, but for the listed slides', async () => {
  const listed: string[] = JSON.parse(readFileSync(new URL('./numbers-shown-exceptions.json', import.meta.url), 'utf8'));
  const found: string[] = [];
  (await copiedDecks()).forEach((d) => d.slides.forEach((slide) => {
    const s = slide as unknown as Record<string, unknown>, shown = shownOf(s);
    for (const { token } of tokensOf([s.title, s.line].filter((t) => typeof t === 'string').join(' '))) {
      if (token.kind !== 'value' || token.at) continue;
      if (!shown.has(token.key)) found.push(`${d.id}/${s.id}: ${token.key}`);
    }
  }));
  const uniq = [...new Set(found)];
  assert.deepEqual(uniq.filter((e) => !listed.includes(e)), [], 'these slides cite a number nothing on them shows: add the reading to the slide\'s tiles (a patch in scripts/source-edits.mjs), do not list them');
  assert.deepEqual(listed.filter((e) => !uniq.includes(e)), [], 'these slides now show what they cite: take them off tests/numbers-shown-exceptions.json (the list only shrinks)');
});

test('the five slides of the review (03.10, 05.9.2, 06.3, 06.4, 07.2.2) show every number they cite', async () => {
  const ds = await copiedDecks();
  for (const [deck, id] of [['prehepatic', 'liver'], ['outflow', 'web'], ['pregnancy', 'weeks'], ['pregnancy', 'inflow'], ['next-bleed', 'after']] as const) {
    const s = ds.find((d) => d.id === deck)!.slides.find((x) => x.id === id) as unknown as Record<string, unknown>, shown = shownOf(s);
    for (const { token } of tokensOf(String(s.line))) if (token.kind === 'value' && !token.at) assert.ok(shown.has(token.key), `${deck}/${id} cites {${token.key}}`);
  }
});

// Every talk (Mohammad lifted the core-only freeze, 1 Dec 2026): no slide of any of the 42 talks keeps a slide on the list. Each number its words cite is a tile (one source: the engine's reading) or a number its instrument prints.
test('no slide of any talk is on the exceptions list: every number its words cite is shown with it', () => {
  const listed: string[] = JSON.parse(readFileSync(new URL('./numbers-shown-exceptions.json', import.meta.url), 'utf8'));
  assert.deepEqual(listed, [], 'a slide cites a number nothing shows');
});
