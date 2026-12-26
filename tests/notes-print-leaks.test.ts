// Words of the live app that the printed notes must not carry (14 Dec 2026 audit, item 7):
//   1. a monitor drawn on paper before its tip is in says where the tracing starts, never "Waiting for the portal vein." (a screen's state);
//   2. a figure's caption never ends ", now" (the screen's moment): the flows card's label is its title, then the shares;
//   3. a FibroScan caption names its case in brackets after the method, only for a title that is a patient or a case ("A man with hepatitis B, lost to follow-up"), never spliced on with a comma;
//   4. the SOS ascitic protein is said once, the same way, in every talk that teaches it: it varies (most of 116 patients with pyrrolizidine alkaloid-induced SOS had a low one, Liu 2020),
//      so no talk says the protein is high in SOS or uses it to tell SOS from cirrhosis.
import test from 'node:test';
import assert from 'node:assert/strict';
import { monitorFrame } from '../src/ui/tests/ir/monitor.ts';
import { newWave } from '../src/ui/tests/kit/hvpg-clock.js';
import { scriptById, SCRIPT_IDS } from '../src/ui/tests/ir/kit/reading-scripts.js';
import { flowsSummary, FLOWS_TITLE } from '../src/ui/charts/flows/parts.ts';
import { createServer } from 'vite';
import { loadBuiltin, builtinDecks, lazyDecks } from '../src/decks/registry.ts';
import { textbookDeck } from '../src/decks/say/textbook.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';

const words = (f: { shapes: readonly { k: string }[] }): string => (f.shapes as readonly TextShape[]).filter((s) => s.k === 'text').map((s) => s.s).join(' | ');

test('a monitor on paper, before the tip is in, never says it is waiting', () => {
  assert.ok((SCRIPT_IDS as string[]).length > 2, `${(SCRIPT_IDS as string[]).length} monitor scripts`);
  for (const id of SCRIPT_IDS as string[]) {
    const S = scriptById(id) as { win: number[] } | null;
    assert.ok(S, id);
    for (const paper of [true, false]) {
      const st = { ph: 'enter', t: 0, v: { a: NaN, b: NaN, g: NaN }, running: true, wave: newWave(), probing: false, paper } as never;
      const w = words(monitorFrame({}, S, st, 520, 220, id));
      if (paper) assert.doesNotMatch(w, /Waiting for/, `${id}: ${w}`);
    }
  }
  // (the screen keeps its own words: the live card still waits)
  const live = words(monitorFrame({}, scriptById('eus'), { ph: 'enter', t: 0, v: { a: NaN, b: NaN, g: NaN }, running: true, wave: newWave(), probing: false } as never, 520, 220, 'eus'));
  assert.match(live, /Waiting for the portal vein/);
});

test('the flows card\'s label is its title, then the shares, and no caption ends ", now"', () => {
  const parts = [{ id: 'liver', name: 'Through the liver', tone: 'flow-normal', pct: 60 }, { id: 'other', name: 'Other', tone: 'text-3', pct: 40 }];
  const label = flowsSummary(parts, null, 'portal');
  assert.ok(label.startsWith(`${FLOWS_TITLE}: `), label);
  assert.doesNotMatch(label.split(':')[0]!, /\bnow\b/);
});

test('a FibroScan caption names its case in brackets, only for a patient or a case', { timeout: 300_000 }, async () => {
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
  try {
    const { whoseMap } = await server.ssrLoadModule('/src/ui/tests/fibro/print.tsx');
    const { instrumentCaption } = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
    fibro(whoseMap, instrumentCaption);
  } finally { await server.close(); }
});

function fibro(whoseMap: (s: { title: string }, zone: string) => { named: string; zone: string }, instrumentCaption: (k: string, l: string, h: string, w: { named?: string; zone?: string }) => string): void {
  const man = whoseMap({ title: 'A man with hepatitis B, lost to follow-up' }, 'indeterminate');
  assert.equal(man.named, ' (a man with hepatitis B, lost to follow-up)');
  assert.equal(whoseMap({ title: 'Case 5: splenomegaly after schistosomiasis' }, '').named, ' (splenomegaly after schistosomiasis)');
  assert.equal(whoseMap({ title: 'Measuring liver stiffness' }, '').named, '');
  assert.equal(whoseMap({ title: 'How well does his liver work at year 0?' }, '').named, '');
  const cap = instrumentCaption('fibroscan', 'Liver stiffness', 'map', man);
  assert.match(cap, /^Liver elastogram by transient elastography \(a man with hepatitis B, lost to follow-up\): the shear wave's path/);
  assert.doesNotMatch(cap, /elastography, A /);
}

test('no talk says the ascitic protein is high in sinusoidal obstruction syndrome, or tells it from cirrhosis by the protein', async () => {
  const ids = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
  const bad: string[] = [];
  let read = 0;
  for (const id of ids) {
    const d = textbookDeck((await loadBuiltin(id))!);
    // (a slide's line and notes are read by sentence, a sentence with the ones either side of it; a question with its answer is one unit: they stand apart on the page)
    const flows = d.slides.flatMap((s) => [s.line, s.notes, s.vignette].filter((t): t is string => !!t));
    const units = [...flows.map((t) => t.split(/(?<=[.?!])\s+/)), ...d.checks, ...d.slides.map((s) => s.ask ?? [])].map((u) => u.filter(Boolean));
    for (const sens of units) {
      for (const [i, sen] of sens.entries()) {
        read++;
        const near = [sens[i - 1], sen, sens[i + 1]].filter(Boolean).join(' ');
        const claim = /protein-rich|high (?:total )?protein|sinusoids still leak/i.exec(sen)?.[0];
        if (claim && /sinusoidal obstruction|\bSOS\b/i.test(near) && !/\bvar(?:y|ies)\b|low one|low protein/i.test(near)) bad.push(`${id}: "${claim}" in ${near.slice(0, 160)}`);
      }
    }
  }
  assert.ok(read > 6500, `${read} sentences read`);
  assert.deepEqual(bad, [], 'SOS ascitic protein varies (Liu, BMC Gastroenterol 2020, PMID 32019495): say so, or leave the protein out');
});
