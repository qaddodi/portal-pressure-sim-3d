// Every question a talk asks gives each of its options its OWN authored feedback, whatever order the options are pressed in (the reviewer's answer audit of build fd652199, 12 Dec: 38 groups of
// choices gave the first answer's feedback to every option, because the question keeps the first answer and the capture pressed the rest without asking it again). The card is rendered for real
// (react-dom/server through Vite, as tests/choice-nouns.test.ts) from the app's own store, each option is pressed from the question asked again (capture-choices.ts reopenQuestion), forward,
// reverse and in a seeded shuffle, and what the card says is read back: the option chosen, "Right." or "Not quite.", and the authored reason of THAT option. The reviewer's 38 groups are the
// regression list (tests/fixtures/answer-audit-groups.json).
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type Plugin } from 'vite';
import { readFileSync } from 'node:fs';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import type { Deck } from '../src/decks/schema.ts';

const groups = (JSON.parse(readFileSync(new URL('./fixtures/answer-audit-groups.json', import.meta.url), 'utf8')) as { groups: { deck: string; stop: number; options: string[] }[] }).groups;
const decks: Deck[] = [];
for (const d of UI.decks) { const deck = await loadBuiltin(d.id); if (deck) decks.push(deck); }

const stackNow: Plugin = {
  name: 'stack-now', enforce: 'pre',
  load(id) {
    if (!id.split('?')[0].endsWith('/src/ui/cards/useStack.ts')) return undefined;
    return "import { reconcile } from './stack.ts';\nexport function useStack(wanted) { return { entries: reconcile([], wanted ? { key: wanted.key, id: wanted.id } : null), gone() {} }; }";
  },
};
const unescape = (s: string): string => s.replace(/&#x27;/g, '\'').replace(/&#39;/g, '\'').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<!-- -->/g, '');
const strip = (s: string): string => unescape(s.replace(/<[^>]+>/g, ''));
/** A seeded shuffle (mulberry32): the same "random" order every run. */
function shuffled<T>(a: readonly T[], seed: number): T[] {
  const out = [...a]; let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j]!, out[i]!]; }
  return out;
}

/** Plays every question of every talk in three orders; `again` asks the question again before each press (what the capture does). Returns what is wrong on the card. */
async function play(again: boolean): Promise<{ bad: string[]; questions: number; pressed: number; asked: Set<string> }> {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', plugins: [stackNow], server: { middlewareMode: true, hmr: false, watch: null } });
  try {
    const { CardLayer } = await server.ssrLoadModule('/src/ui/cards/CardLayer.tsx');
    const { useUi } = await server.ssrLoadModule('/src/ui/ui-store.ts');
    const { useInteract } = await server.ssrLoadModule('/src/ui/deck/interact-state.ts');
    const { reopenQuestion } = await server.ssrLoadModule('/src/ui/debug/audit/capture-choices.ts');
    const { wasRight } = await server.ssrLoadModule('/src/decks/interact.ts');
    const { judgeFeedback } = await server.ssrLoadModule('/src/ui/debug/audit/answer-judge.ts');
    const { stopsOf } = await server.ssrLoadModule('/src/ui/deck/presenter-machine.ts');
    const bad: string[] = [], asked = new Set<string>();
    let questions = 0, pressed = 0;
    for (const deck of decks) {
      const stops = stopsOf(deck);
      stops.forEach((st: { kind: string; slide?: Deck['slides'][number]; beats: number }, at: number) => {
        const c = st.kind === 'slide' ? st.slide!.interact?.commit : undefined;
        if (!c || c.kind !== 'choose') return;
        questions++; asked.add(`${deck.title}|${at + 1}`);
        const key = `${deck.id}/${st.slide!.id}`, n = c.options.length, idx = Array.from({ length: n }, (_, i) => i);
        // (authored: at least one option is the right one, and a question with several right ones says so on purpose)
        if (!c.options.some((o: { right?: boolean }) => o.right)) bad.push(`${key}: no option is authored right`);
        for (const [order, ks] of [['forward', idx], ['reverse', [...idx].reverse()], ['shuffled', shuffled(idx, 20261212 + questions)]] as const) {
          useUi.getState().setViewport({ w: 440, h: 956, safe: { top: 0, right: 0, bottom: 0, left: 0 } });
          useUi.getState().setStops(stops);
          useUi.setState({ pos: { stop: at, beat: 0 } });
          // (the slide on show asks afresh: leaving it forgets the answer)
          useInteract.setState({ key: '', answer: null, committed: false });
          for (const k of ks) {
            useInteract.getState().open(key);
            if (again) reopenQuestion();
            useInteract.getState().commit(key, k);
            pressed++;
            const html = renderToString(createElement(CardLayer, { deck }));
            const at0 = html.indexOf('class="pz-int"');
            if (at0 < 0) { bad.push(`${key} ${order} option ${k + 1}: no question on the card`); continue; }
            // (the markup the capture reads its answer back from: capture-choices.ts optionOf, answerTaken, feedbackProblem)
            if (!/class="pz-int"[^>]*data-kind="choose"[^>]*data-done=""/.test(html.slice(at0 - 10, at0 + 200)) || !/class="pz-ab pz-int-opts"/.test(html)) bad.push(`${key} ${order}: the card's markup is not the one the capture reads`);
            const card = html.slice(at0), said = card.match(/class="pz-int-said"[^>]*data-right="(true|false)"[^>]*>(.*?)<\/div><\/div>/s);
            const opts = [...card.slice(0, card.indexOf('pz-int-said')).matchAll(/<button[^>]*class="pz-abb"[^>]*>/g)].map((m) => /data-on/.test(m[0]));
            const o = c.options[k];
            const want = wasRight(c, k), line = said ? strip(said[2]!.match(/<p[^>]*>(.*?)<\/p>/s)?.[1] ?? '') : '';
            const where = `${key} ${order}, option ${k + 1} "${o.text}"`;
            if (opts.filter(Boolean).length !== 1 || !opts[k]) bad.push(`${where}: the card does not show option ${k + 1} as the one chosen (${opts.map((x) => (x ? 1 : 0)).join('')})`);
            if (!said) { bad.push(`${where}: no feedback on the card`); continue; }
            // (the audit's own judge, on what the page reads back: one `pz-int-said` block, its data-right, and the chosen option's own cell. 9ccf7294 read the first of many blocks and failed 150 right answers)
            const cell = card.match(/class="pz-int-fb"[^>]*data-on=""[^>]*>\s*<p class="pz-int-p">(.*?)<\/p>/s);
            const read = { blocks: (card.match(/class="pz-int-said"/g) ?? []).length, said: said[1], line: cell ? strip(cell[1]!) : '' };
            const problem = judgeFeedback({ options: c.options.map((x: { text: string; why: string }, j: number) => ({ text: x.text, why: unescape(x.why), right: wasRight(c, j) })) }, k, read);
            if (problem) bad.push(`${where}: the audit's judge says "${problem}"`);
            if (said[1] !== String(want)) bad.push(`${where}: authored ${want ? 'right' : 'wrong'}, the card says ${said[1] === 'true' ? 'right' : 'wrong'}`);
            if (!line.startsWith(want ? 'Right.' : 'Not quite.')) bad.push(`${where}: authored ${want ? 'right' : 'wrong'}, the feedback line reads "${line.slice(0, 30)}"`);
            if (!line.includes(unescape(o.why).slice(0, 40))) bad.push(`${where}: the feedback is not that option's own reason ("${line.slice(0, 60)}")`);
          }
        }
      });
    }
    return { bad, questions, pressed, asked };
  } finally {
    (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = live;
    await server.close();
  }
}


test('every option of every question gives its own authored feedback, forward, reverse and shuffled, and the reviewer\'s 38 groups are among them', { timeout: 300_000 }, async () => {
  const { bad, questions, pressed, asked } = await play(true);
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length} wrong or shared answers over ${pressed} presses of ${questions} questions`);
  assert.ok(questions >= groups.length && pressed >= 3 * questions, `${questions} questions, ${pressed} presses`);
  const missing = groups.filter((g) => !asked.has(`${g.deck}|${g.stop}`)).map((g) => `${g.deck} ${g.stop}`);
  assert.deepEqual(missing, [], 'a group of the reviewer\'s answer audit that is no question of the talks');
});

test('without asking the question again the first answer stands and every later option shows ITS feedback (the cause of the audit\'s 38 groups, and the check that finds it)', { timeout: 300_000 }, async () => {
  const { bad, questions } = await play(false);
  assert.ok(bad.length >= questions, `${bad.length} wrong cards over ${questions} questions: the check sees a shared answer`);
  assert.match(bad.join('\n'), /the card does not show option \d as the one chosen|authored (right|wrong)/);
});
