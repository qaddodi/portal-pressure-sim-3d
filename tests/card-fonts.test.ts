// A card is let in on a measure taken with ITS fonts in, not the page's (16 Dec 2026, Circulation 6 on an iPhone: the words card, set in Inter, waited 8 s for the maths face only the data card's equation draws).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardFontsLoaded, fontRuns, usedFontsLoaded, type FontCheck } from '../src/ui/cards/card-fonts.ts';

/** A font set: `loading` names the families still on their way; check() is false for a text run set in one of them (as document.fonts.check is for a face that covers the text). */
const set = (loading: string[], status = loading.length ? 'loading' : 'loaded'): FontCheck & { asked: string[] } => {
  const asked: string[] = [];
  return { status, asked, check: (font) => { asked.push(font); return !loading.some((f) => font.includes(f)); } };
};
const INTER = 'normal 400 17px Inter, system-ui', STIX = 'normal 700 16px "STIX Two Math", "Cambria Math"';

test('a card set in Inter is measured with its fonts in while the maths face is still loading; a card with an equation is not', () => {
  const fonts = set(['STIX Two Math']);
  assert.equal(fonts.status, 'loading');
  assert.equal(usedFontsLoaded([{ font: INTER, chars: 'Sinusoid' }], fonts), true, 'the words card does not wait for a face it does not draw');
  assert.equal(usedFontsLoaded([{ font: INTER, chars: 'Jv' }, { font: STIX, chars: '𝐽' }], fonts), false, 'the card that draws the equation waits for it');
});

test('with every face in, the answer is true without a walk; with nothing set in a loading face, true', () => {
  const done = set([]);
  assert.equal(cardFontsLoaded([], done), true);
  assert.deepEqual(done.asked, [], 'no check is made when the set is loaded');
  assert.equal(cardFontsLoaded([], set(['Inter'])), true, 'a card with no text is not waiting for a face');
  assert.equal(cardFontsLoaded([], undefined), true, 'no fonts API: nothing to wait for');
});

test('a font string the browser refuses is judged by the whole set, the old rule', () => {
  const bad: FontCheck = { status: 'loading', check: () => { throw new SyntaxError('bad font'); } };
  assert.equal(usedFontsLoaded([{ font: 'x', chars: 'a' }], bad), false);
  assert.equal(usedFontsLoaded([{ font: 'x', chars: 'a' }], { ...bad, status: 'loaded' }), true);
});

/** A tiny tree: elements with a tag, a style and children; text nodes. Enough for the walker (createTreeWalker over text, parentElement). */
interface N { tag?: string; text?: string; style?: Record<string, string>; kids?: N[] }
function dom(root: N): { el: Element; styleOf: (e: Element) => never } {
  const parents = new Map<object, object>(), texts: { text: string; parent: object }[] = [], styles = new Map<object, Record<string, string>>();
  const mk = (n: N, parent: object | null): object => {
    const o: Record<string, unknown> = { tagName: (n.tag ?? 'DIV').toUpperCase() };
    styles.set(o, { ...(parent ? styles.get(parent) : { fontStyle: 'normal', fontWeight: '400', fontSize: '17px', fontFamily: 'Inter' }), ...n.style });
    for (const k of n.kids ?? []) { if (k.text !== undefined) texts.push({ text: k.text, parent: o }); else mk(k, o); }
    if (parent) parents.set(o, parent);
    return o;
  };
  const el = mk(root, null) as Record<string, unknown>;
  const nodes = texts.map((t) => ({ textContent: t.text, parentElement: t.parent }));
  el.ownerDocument = { createTreeWalker: () => { let i = 0; return { nextNode: () => nodes[i++] ?? null }; } };
  return { el: el as unknown as Element, styleOf: ((e: object) => styles.get(e)) as never };
}

test('the walk names each face a card draws with its characters, skips script and style, and merges runs in one face', () => {
  const { el, styleOf } = dom({ kids: [
    { text: 'Portal venule ' },
    { tag: 'span', style: { fontWeight: '600' }, kids: [{ text: '9.2' }] },
    { tag: 'math', style: { fontFamily: '"STIX Two Math"' }, kids: [{ text: '𝐽v = K' }] },
    { tag: 'style', kids: [{ text: '.x { color: red }' }] },
    { text: '   ' },
    { text: ' more' },
  ] });
  const runs = fontRuns([el], styleOf);
  const by = new Map(runs.map((r) => [r.font, r.chars]));
  assert.equal(runs.length, 3);
  assert.ok(by.get('normal 400 17px Inter')!.includes('P') && by.get('normal 400 17px Inter')!.includes('m'), 'the words in the base face');
  assert.equal(by.get('normal 600 17px Inter'), '9.2');
  assert.ok(by.get('normal 400 17px "STIX Two Math"')!.includes('𝐽'));
  assert.ok(![...by.values()].some((c) => c.includes('{')), 'a style element is not drawn text');
});
