// The printed and PDF speaker notes (src/ui/deck/handout.ts; redesign of 29 Nov 2026, docs/handouts.md). The page is written from the talk the app plays when Print is pressed, so
// nothing on it can be older than the slides: these tests hold that for every talk.
import { textbook, textbookDeck } from '../src/decks/say/textbook.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML, lineText, splitSources, blocksOf, minuteAt, CSS, eqHTML, sheetFit, screenWidth } from '../src/ui/deck/handout.ts';
import { sheetBox } from '../src/ui/deck/notes-pages.ts';
import { sameAsk, sameQuestion } from '../src/ui/deck/same-question.ts';
import type { EqPart } from '../src/decks/schema.ts';
import { SPLIT_PAGES } from '../src/decks/overlay.ts';
import { userDeck } from '../src/ui/deck/user-deck.ts';
import type { Deck } from '../src/decks/schema.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const all = async (): Promise<Deck[]> => Promise.all(IDS.map(async (id) => (await loadBuiltin(id))!));
const count = (s: string, sub: string) => s.split(sub).length - 1;
const part = (html: string, id: string) => html.slice(html.indexOf(`id="${id}"`), id === 'run' ? html.indexOf('id="full"') : undefined);

test('a reading prints in its own unit, as its tile prints it, never as mmHg when it is not a pressure (the old page printed "4800.0 mmHg" for 4.8 L of ascites)', () => {
  assert.equal(lineText('ascites {asc}, platelets {plt}, HVPG {hvpg}', { asc: 4800, plt: 80, hvpg: 11.12 }), 'ascites 4.8\u00a0L, platelets 80K, HVPG 11.1\u00a0mmHg');
  assert.equal(lineText('PV {pv:0}', {}), 'PV —', 'a reading not known is a dash');
  assert.equal(lineText('was {hvpg@a}', { hvpg: 1 }, (id) => (id === 'a' ? { hvpg: 14.04 } : null)), 'was 14.0\u00a0mmHg', 'a reading at another slide');
});

test('every talk prints one block per slide the author wrote: a slide cut into several cards is one block, with its note and question once', async () => {
  for (const d of await all()) {
    const html = handoutHTML(d, []);
    const blocks = blocksOf(d);
    const cut = Object.entries(SPLIT_PAGES).filter(([k]) => k.startsWith(`${d.id}/`)).reduce((a, [, n]) => a + n - 1, 0);
    assert.equal(blocks.length, d.slides.length - cut, `${d.id}: the cut slides gather back`);
    assert.equal(count(html, '<section class="slide">'), blocks.length, d.id);
    for (const b of blocks) {
      // (the question as the notes print it: its textbook wording, decks/say/textbook.ts)
      // (and with its abbreviations spelled out where the talk first uses them, decks/say/glossary.ts)
      const sd = textbookDeck(d), spelled = sd.slides.find((x) => x.id === b.parts[0]!.id)!.ask;
      const spelledAsks = (x: (typeof blocks)[number]) => x.parts.flatMap((p) => { const a = sd.slides.find((y) => y.id === p.id)?.ask; return a ? [a] : []; });
      const q = spelled?.[0];
      const twinAsk = spelled && [...sd.checks, ...blocks.flatMap((x) => (x === b ? [] : spelledAsks(x)))].some((c) => sameAsk([c[0], c[1]], [q!, spelled![1]]));
      const e = (t: string) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      // (or the notes ask the same question once, in another wording: the quick check's, handout.ts later)
      const printed = [...html.matchAll(/<p class="q">([^<]*)<\/p>/g)].map((m) => m[1]!);
      if (q) assert.ok(count(html, `<p class="q">${e(q)}</p>`) >= 1 || printed.some((p) => sameQuestion(p, e(q))) || !!twinAsk, `${d.id}/${b.parts[0]!.id}: its question prints`);
    }
    // (no slide's note prints twice: the cut slides' copies were the doubled notes of the old page)
    const says = [...html.matchAll(/<div class="say">([\s\S]*?)<\/div>/g)].map((m) => m[1]);
    assert.equal(new Set(says).size, says.length, `${d.id}: a note printed twice`);
  }
});

test('the page shows no picture of another app, carries the app\'s own two faces, and no inline handler', async () => {
  const d = (await loadBuiltin('varices'))!;
  const html = handoutHTML(d, [], 'https://x.test/app/');
  assert.doesNotMatch(html, /<img|<figure|brand\/handout/);
  assert.match(html, /font-family: 'Inter'; [^}]*url\(https:\/\/x\.test\/app\/fonts\/inter-latin\.woff2\)/);
  assert.match(html, /font-family: 'Fraunces'; [^}]*fraunces-latin\.woff2/);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
  assert.match(html, /<button type="button" id="print" hidden>Print or save as PDF<\/button>/);
  assert.doesNotMatch(handoutHTML(d, [], 'https://x.test/a"b/'), /url\([^)]*"/, 'an odd address writes no font rule');
  // (the faces and ranges are fonts.css's own)
  const css = readFileSync('public/fonts/fonts.css', 'utf8');
  const faces = css.matchAll(/font-family: '(Inter|Fraunces)';[^}]*?src: url\(([\w-]+\.woff2)\)[^}]*?unicode-range: ([^;]+);/g);
  for (const m of faces) assert.ok(html.includes(`url(https://x.test/app/fonts/${m[2]}) format('woff2'); unicode-range: ${m[3]};`), m[2]);
});

test('a note\'s source sentences print apart, small, at the foot; the rest is what to say', () => {
  assert.deepEqual(splitSources('Source: Baveno VIII 4.6; AASLD 2024. Carvedilol is held. Sources: X 1.'), { say: 'Carvedilol is held.', sources: ['Baveno VIII 4.6; AASLD 2024', 'X 1'] });
  assert.deepEqual(splitSources('No source here.'), { say: 'No source here.', sources: [] });
});

test('the cover carries the title, the objectives and the outline; each block its slide number, and no minute; the quick check closes it', async () => {
  const d = (await loadBuiltin('hvpg'))!;
  const html = handoutHTML(d, [{ hvpg: 11.6 }]);
  assert.ok(html.includes(`<h1>${d.title}</h1>`));
  for (const o of d.objectives) assert.ok(html.includes(o.replace(/"/g, '&quot;')), o);
  // (a question that reads the model carries tokens: its words up to the first one stand in the cover's quick check)
  for (const [q] of d.checks) assert.ok(html.includes(q.split('{')[0]!.replace(/&/g, '&amp;').replace(/"/g, '&quot;')));
  assert.equal(minuteAt({ minutes: 20, slides: new Array(10) as never }, 5), 10);
  // (the notes carry the number in the title line and the slide's part of the talk in the small line over it; no minute: they are the learner's, owner 1 Dec "forget about 0 min")
  assert.match(part(html, 'full'), /<p class="kick">[^<·]*<\/p><h2><span class="hn n">1<\/span>/);
  assert.doesNotMatch(html, /class="kick">[^<]*\d min<|id="run"/);
  assert.ok(!handoutHTML({ ...d, title: '<img src=x onerror=alert(1)>' }, []).includes('<img src=x'), 'a title is escaped');
  const mine = userDeck({ id: 'm1', title: 'Mine', summary: 's', steps: [{ title: 'One', preset: 'healthy', notes: 'n' }] } as never);
  // (a script of your own prints as a lecture like any other: no app word on its cover, owner 14 Dec 2026 "read like a medical textbook")
  assert.doesNotMatch(handoutHTML(mine, []), /Your script|\d+ slides/);
});

test('the print rules: a block\'s top never breaks, the full notes print in two columns, any paper size, ink on white with the panel kept', () => {
  // (owner, 1 Dec 2026, "Two columns, recs 2 to 6": docs/approved/notes-pdf-layout.md)
  assert.match(CSS, /\.top \{[^}]*break-inside: avoid/);
  assert.doesNotMatch(CSS, /\.slide \{[^}]*display: grid/, 'a block is a plain block: no number gutter (and WebKit pages a grid box badly)');
  const print = CSS.slice(CSS.indexOf('@media print'));
  // (the notes tab lays the two columns out as sheets itself, notes-pages.ts; a saved file, with no script, asks the browser for CSS columns: tests/notes-pages.test.ts)
  assert.match(print, /\.full:not\(\.paged\) \{[^}]*columns: 2;/);
  assert.match(print, /\.full:not\(\.paged\) \.cover, \.full:not\(\.paged\) \.foot \{ column-span: all/);
  assert.match(print, /\.pic \{[^}]*width: 100%/, 'a chart fills its column');
  assert.doesNotMatch(print, /\.check \{[^}]*break-before: page/, 'the questions after the talk run on in the columns');
  assert.match(CSS, /@page \{ margin: [^}]*\}/);
  assert.doesNotMatch(CSS, /@page \{[^}]*size:/, 'the paper is the reader\'s (Letter or A4)');
  assert.match(CSS, /print-color-adjust: exact/);
});

test('on screen the whole sheet fits the screen\'s width at every size, scaled on the element that holds the scale (a phone showed the page cut off at its right edge, 1 Dec)', async () => {
  // (the zoom read --sheet-fit on body while the notes set it on #full, so it stayed unset there and the sheet showed at full size on a 375 px phone)
  const rules = [...CSS.matchAll(/([^{}]+)\{[^}]*var\(--sheet-fit/g)].map((m) => m[1]!.replace(/\/\*[^]*?\*\//g, '').trim());
  assert.deepEqual(rules, ['.sheets .full.paged'], 'the one rule that reads the scale styles the notes section, where it is set');
  const html = handoutHTML((await loadBuiltin(IDS[0]!))!, []);
  assert.match(html, /<section class="layout full" id="full"[^>]*>/, 'the section the scale is set on is the one the rule styles');
  const side = Number(/body \{ margin: 0; padding: 40px (\d+)px/.exec(CSS)?.[1]);
  assert.ok(side > 0, 'the page\'s side padding');
  for (const box of [sheetBox()]) {
    const px = (box.w * 96) / 25.4;
    for (let w = 300; w <= 2000; w += 5) {
      const f = sheetFit(w, box);
      assert.ok(f > 0 && f <= 1, `${box.w} mm at ${w} px: scale ${f}`);
      assert.ok(px * f + 2 * side <= w, `${box.w} mm at ${w} px: ${(px * f + 2 * side).toFixed(1)} px wide`);
      if (w >= px + 2 * side + 8) assert.equal(f, 1, `${box.w} mm at ${w} px: a screen it fits shows it at its size`);
    }
  }
});

test('every equation of every talk prints each subscript the card sets under its term (the page printed "PPG = P − P" and "SAAG = Albumin − Albumin" on eight slides)', async () => {
  const subs = (ps: readonly EqPart[] | undefined): string[] => (ps ?? []).flatMap((p) => [...(p.sub ? [p.sub] : []), ...subs(p.num), ...subs(p.den)]);
  let n = 0;
  for (const d of await all()) {
    const html = handoutHTML(d, []);
    for (const s of d.slides) {
      if (!s.eq?.length) continue;
      const eq = eqHTML(s.eq);
      assert.ok(html.includes(`<p class="eq">${eq}</p>`), `${d.id}/${s.id}: its equation prints`);
      for (const sub of subs(s.eq)) { n++; assert.ok(eq.includes(`<sub>${sub}</sub>`), `${d.id}/${s.id}: "${sub}" prints under its term: ${eq}`); }
    }
  }
  assert.ok(n >= 11, `the subscripts the talks carry today are all checked (${n})`);   // (16 until the gradients talk's equations folded into HVPG, 2 Dec)
  assert.equal(eqHTML([{ tag: 'mi', text: 'P', sub: 'portal vein' }, { tag: 'mo', text: '−' }, { tag: 'mi', text: 'P', sub: 'IVC' }]), 'P<sub>portal vein</sub> − P<sub>IVC</sub>');
  assert.equal(eqHTML([{ tag: 'mfrac', text: 'P ⋅ r / w', num: [{ tag: 'mi', text: 'P' }], den: [{ tag: 'mi', text: 'w' }] }]), 'P ⋅ r / w', 'a fraction with no subscript keeps its own reading');
});

test('a phone fits the sheet to its screen as held, whatever wide width the page reports (his iPhone, Sites 3, 14 Dec: the sheet shown at full size, cut at the right)', () => {
  // (iOS reported the 1280 px frame the figures were drawn in as the layout width and the window's)
  assert.equal(screenWidth(1280, 1280, 440), 440);
  assert.equal(screenWidth(1280, 0, 956), 956);
  // (a desktop reports no screen as held: its layout width, which leaves out the scroll bar)
  assert.equal(screenWidth(1265, 1280, 0), 1265);
  assert.equal(screenWidth(0, 390, 0), 390);
  const box = sheetBox(), px = (box.w * 96) / 25.4;
  assert.ok(px * sheetFit(screenWidth(1280, 1280, 440), box) < 440, 'the whole sheet within a 440 px screen');
});

test('a long medical word breaks after its prefix, never inside it (the outside audit, 14 Dec: "tran-sjugular")', async () => {
  const { softHyphens } = await import('../src/ui/deck/notes-type.ts');
  assert.equal(softHyphens('a transjugular route'), 'a trans­jugular route');
  assert.equal(softHyphens('the portosystemic gradient'), 'the porto­systemic gradient');
  assert.equal(softHyphens('Intrahepatic'), 'Intra­hepatic');
  // (a vowel after the prefix, or a short word, is left to the browser)
  assert.equal(softHyphens('transient transudate transit'), 'transient transudate transit');
});

test('an equation prints in the one maths face the notes carry (STIX Two Math), from the app\'s own fonts folder, on every device', async () => {
  const { existsSync, statSync, readFileSync } = await import('node:fs');
  const html = handoutHTML((await loadBuiltin('varices'))!, [], 'https://x.test/app/');
  for (const f of ['stix-two-math-eq', 'stix-two-math']) assert.match(html, new RegExp(`font-family: 'STIX Two Math'; [^}]*url\\(https://x\\.test/app/fonts/${f}\\.woff2\\)`));
  const file = new URL('../public/fonts/stix-two-math.woff2', import.meta.url);
  assert.ok(existsSync(file) && statSync(file).size > 100_000, 'the font file is bundled');
  assert.match(readFileSync(new URL('../public/fonts/fonts.css', import.meta.url), 'utf8'), /font-family: 'STIX Two Math'[^}]*stix-two-math\.woff2/);
});

test('every block of words on a sheet is set to avoid a lone short last word (pretty), every title and question to balance, a key line to fill its lines: no block is left to the browser\'s default', async () => {
  const { CSS } = await import('../src/ui/deck/handout.ts');
  assert.match(CSS, /\.full\.paged :is\(p, li, dd, td, th, \.fig-key \.fk-name\) \{ text-wrap: pretty; \}/);
  assert.match(CSS, /\.full\.paged :is\(h1, h2, \.ask \.q, \.check \.q\) \{ text-wrap: balance; \}/);
  assert.match(CSS, /\.full\.paged :is\(\.line-say, \.line-say p\) \{[^}]*text-wrap: wrap; \}/);
});
