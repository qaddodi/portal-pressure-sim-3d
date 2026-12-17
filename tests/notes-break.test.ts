// One rule for where a paragraph breaks, beside a plate's figure as at a column's foot (Journal Notes review, 15 Dec): sentences never end on an abbreviation or at a no-break space,
// a long sentence beside a figure breaks between words instead of leaving the paper blank, and no break leaves a short sentence alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Doc, el, block } from './notes-wrap-dom.ts';
import { LINES_CHARS, WIDOW_CHARS, breakToFit, fill, sentencesOf, storyOf } from '../src/ui/deck/notes-wrap.ts';

const long = (n: number): string => 'word '.repeat(n).trim();
const fitsTo = (n: number) => (head: string): boolean => head.length <= n;

test('a sentence never ends on an abbreviation or at a no-break space, and the pieces give the paragraph back', () => {
  const t = 'Dr. Patel saw it, e.g. TIPS vs. HVPG. See Fig. 3. “Why?” Next one. 12 patients bled. Class C. It ends.';
  const said = sentencesOf(t);
  assert.deepEqual(said, ['Dr. Patel saw it, e.g. TIPS vs. HVPG.', 'See Fig. 3.', '“Why?”', 'Next one.', '12 patients bled.', 'Class C.', 'It ends.']);
  assert.equal(said.join(' '), t);
  assert.deepEqual(sentencesOf('Is it safe? No. It is not.'), ['Is it safe?', 'No.', 'It is not.']);
});

test('a word break never ends the piece that stays on a comparison sign', () => {
  const t = `${'the gradient was measured with care '.repeat(5)}and HVPG ≥ 10 ${'confirms it in this patient again '.repeat(5)}`.trim();
  for (let n = 150; n < t.length - 120; n++) {
    const cut = breakToFit(t, fitsTo(n));
    if (cut) assert.ok(!/[<>≤≥=±≈~]$/.test(cut[0]), `cut at ${n}: ${cut[0].slice(-12)}`);
  }
});


test('a break between sentences steps back rather than leave a short last sentence alone, and none keeps one short sentence', () => {
  const a = `A ${long(30)}.`, b = `B ${long(30)}.`, c = 'Short end.';
  assert.deepEqual(breakToFit(`${a} ${b} ${c}`, fitsTo(a.length + b.length + 1)), [a, `${b} ${c}`]);
  assert.equal(breakToFit(`Too short. And ${long(20)}.`, fitsTo(15)), null);
  // (beside a plate nothing stands alone: the words run on into the columns under it, so the sentences keep as many as fit)
  assert.deepEqual(breakToFit(`${a} ${b} ${c}`, fitsTo(a.length + b.length + 1), false), [`${a} ${b}`, c]);
  assert.deepEqual(breakToFit(`Too short. And ${long(20)}.`, fitsTo(15), false), ["Too short.", `And ${long(20)}.`]);
});

test('one long sentence breaks between words where that keeps three more lines here and a widow\'s worth on each side', () => {
  const t = 'a pressure of 12 mmHg measured after equilibration '.repeat(12).trim() + '.';
  const cut = breakToFit(t, fitsTo(290))!;
  assert.ok(cut, 'a word break');
  assert.ok(cut[0].length >= LINES_CHARS && cut[0].length <= 290 && cut[1].length >= WIDOW_CHARS);
  assert.equal(`${cut[0]} ${cut[1]}`, t);
  assert.ok(!cut[0].endsWith('12') && !cut[1].startsWith('mmHg'), 'a number keeps its unit');
  // (too little would stay, under three lines: the paragraph goes on whole)
  assert.equal(breakToFit(t, fitsTo(100)), null);
});

test('beside a plate the words fill by the same rule: a long sentence no longer leaves the paper blank', () => {
  const doc = new Doc();
  const story = storyOf(block(doc, { fig: {}, say: 1 }) as unknown as HTMLElement)!;
  const text = el(doc, 'div', 'plate-text') as unknown as HTMLElement;
  const words = 'a pressure of 12 mmHg measured after equilibration '.repeat(12).trim() + '.';
  const rest = fill({ ...story, paras: [words], after: [], asks: [] }, text, () => (text.textContent ?? '').length > 290, (e) => e.remove());
  const first = text.textContent ?? '';
  assert.ok(first.length >= LINES_CHARS && first.length <= 290, `kept ${first.length}`);
  assert.equal(`${first} ${rest[0]!.textContent}`, words);
});

// A heading's key line breaks between words at a column's foot (leadBreak), the two halves keep their inline marks and together give the line back.
class Nd {
  nodeType: number; nodeValue: string | null; childNodes: Nd[]; parent: Nd | null = null;
  constructor(nodeType: number, nodeValue: string | null, childNodes: Nd[] = []) { this.nodeType = nodeType; this.nodeValue = nodeValue; this.childNodes = childNodes; for (const c of childNodes) c.parent = this; }
  get textContent(): string { return this.nodeType === 3 ? this.nodeValue ?? '' : this.childNodes.map((c) => c.textContent).join(''); }
  cloneNode(deep: boolean): Nd { return new Nd(this.nodeType, this.nodeValue, deep ? this.childNodes.map((c) => c.cloneNode(true)) : []); }
  append(n: Nd): void { this.childNodes.push(n); n.parent = this; }
}
const txt = (s: string): Nd => new Nd(3, s);

test('the key line broken in two keeps its bold words and gives the line back', async () => {
  const { textSlice } = await import('../src/ui/deck/notes-pages.ts');
  const p = new Nd(1, null, [txt('In this patient the HVPG is '), new Nd(1, null, [txt('11 mmHg')]), txt(' (≥10 mmHg): clinically significant portal hypertension.')]);
  const whole = p.textContent;
  for (const at of [10, 28, 30, 36, whole.length - 5]) {
    const a = textSlice(p as never, 0, at) as unknown as Nd, b = textSlice(p as never, at, whole.length) as unknown as Nd;
    assert.equal(a.textContent + b.textContent, whole, `cut at ${at}`);
    assert.equal(a.textContent, whole.slice(0, at));
    assert.ok(a.childNodes.every((c) => c.textContent.length > 0) && b.childNodes.every((c) => c.textContent.length > 0), `no empty node left at ${at}`);
  }
  const b = textSlice(p as never, 35, whole.length) as unknown as Nd;
  assert.equal(b.childNodes[0]!.nodeType, 3, 'the bold run ended before the cut, so only plain text is left');
});
