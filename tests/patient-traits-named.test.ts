// A patient trait is told, never a hidden knob (Mohammad's pick A, 5 Dec 2026, PVT senior review). A trait is how this patient's body answers something, not a disease or a
// treatment: how strongly the portal pressure answers a beta-blocker (nsbbGain, 1 the usual responder). The PVT talk once set its cirrhosis patient to a weaker responder on the
// Carvedilol slide, with no word on any slide, only so that the end of the anticoagulation course cleared the PPG's red line (f5e37edc3, PPG 10.2 to 10.7). The rule, for every
// talk: wherever a slide (or one of its buttons) sets a trait away from its usual value, the words the learner and the speaker get name it, on that slide or, when it is set
// before the treatment it shapes, on the first slide where that treatment acts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';

type Slide = Record<string, unknown> & { id: string; params?: Record<string, unknown>; compare?: { label?: string; params?: Record<string, unknown>; title?: string; line?: string }[] };

/** The traits, their usual value, the words that name them, and the treatment they shape (the drugs a slide turns on). */
export const TRAITS = {
  nsbbGain: { usual: 1, named: /\brespon(?:d|ds|der|ders|se|ses|sive)\b/i, acts: (p: Record<string, unknown> | undefined) => {
    const d = (p?.drugs ?? {}) as Record<string, unknown>;
    return d.propranolol === true || d.carvedilol === true;
  } },
} as const;

const wordsOf = (o: unknown): string => {
  if (!o || typeof o !== 'object') return '';
  const s = o as Record<string, unknown>;
  return ['title', 'vignette', 'line', 'caveat', 'notes', 'ask', 'label'].map((k) => JSON.stringify(s[k] ?? '')).join(' ');
};

/** Every place a trait is set away from usual and the words there do not name it, as "deck/slide: trait value". */
export function unnamedTraits(deck: string, slides: Slide[]): string[] {
  const out: string[] = [];
  slides.forEach((s, i) => {
    for (const [k, t] of Object.entries(TRAITS)) {
      const sets: { v: unknown; words: string }[] = [];
      if (s.params && k in s.params) sets.push({ v: s.params[k], words: wordsOf(s) });
      for (const c of s.compare ?? []) if (c.params && k in c.params) sets.push({ v: c.params[k], words: `${wordsOf(c)} ${wordsOf(s)}` });
      for (const { v, words } of sets) {
        if (v === t.usual) continue;
        // (set before the treatment it shapes: the first slide from here on where that treatment acts names it)
        const first = t.acts(s.params) ? s : slides.slice(i + 1).find((x) => t.acts(x.params) || (x.params && k in x.params) || x.preset);
        const told = t.named.test(words) || (first && first !== s && t.acts(first.params) && t.named.test(wordsOf(first)));
        if (!told) out.push(`${deck}/${s.id}: ${k} ${String(v)}`);
      }
    }
  });
  return out;
}

test('the rule: an unnamed trait is caught, one named on its slide or where its treatment starts is not', () => {
  const carv = { drugs: { carvedilol: true } };
  assert.deepEqual(unnamedTraits('t', [{ id: 'a', params: { ...carv, nsbbGain: 0.8 }, line: 'Carvedilol lowers the pressure.' }]), ['t/a: nsbbGain 0.8']);
  assert.deepEqual(unnamedTraits('t', [{ id: 'a', params: { ...carv, nsbbGain: 1.3 }, notes: 'This man is a clear responder.' }]), []);
  assert.deepEqual(unnamedTraits('t', [{ id: 'a', params: { nsbbGain: 0.7 } }, { id: 'b', params: carv, line: 'He responds less than most.' }]), []);
  assert.deepEqual(unnamedTraits('t', [{ id: 'a', params: { nsbbGain: 0.7 } }, { id: 'b', params: carv, line: 'Carvedilol lowers it.' }]), ['t/a: nsbbGain 0.7']);
  assert.deepEqual(unnamedTraits('t', [{ id: 'a', params: carv, compare: [{ label: 'Strong responder', params: { nsbbGain: 2 } }] }]), []);
  assert.deepEqual(unnamedTraits('t', [{ id: 'a', params: { ...carv, nsbbGain: 1 } }]), [], 'the usual value is no trait');
});

test('no talk sets a patient trait its words do not name', async () => {
  const bad: string[] = [];
  let slides = 0;
  for (const id of SOURCE_IDS) { const s = (await loadSource(id)).slides as unknown as Slide[]; slides += s.length; bad.push(...unnamedTraits(id, s)); }
  assert.ok(slides > 300, `${slides} slides looked at`);
  assert.deepEqual(bad, [], bad.join('\n'));
});
