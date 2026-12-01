// The printed and PDF speaker notes (src/ui/deck/handout.ts; redesign of 29 Nov 2026, docs/handouts.md). The page is written from the talk the app plays when Print is pressed, so
// nothing on it can be older than the slides: these tests hold that for every talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML, lineText, splitSources, blocksOf, minuteAt, CSS, eqHTML } from '../src/ui/deck/handout.ts';
import type { EqPart } from '../src/decks/schema.ts';
import { SPLIT_PAGES } from '../src/decks/overlay.ts';
import { userDeck } from '../src/ui/deck/user-deck.ts';
import type { Deck } from '../src/decks/schema.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const all = async (): Promise<Deck[]> => Promise.all(IDS.map(async (id) => (await loadBuiltin(id))!));
const count = (s: string, sub: string) => s.split(sub).length - 1;
const part = (html: string, id: string) => html.slice(html.indexOf(`id="${id}"`), id === 'run' ? html.indexOf('id="full"') : undefined);

test('a reading prints in its own unit, as its tile prints it, never as mmHg when it is not a pressure (the old page printed "4800.0 mmHg" for 4.8 L of ascites)', () => {
  assert.equal(lineText('ascites {asc}, platelets {plt}, HVPG {hvpg}', { asc: 4800, plt: 80, hvpg: 11.12 }), 'ascites 4.8\u00a0L, platelets 80,000/µL, HVPG 11.1\u00a0mmHg');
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
      const q = b.parts[0]!.ask?.[0];
      const e = (t: string) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      if (q) assert.ok(count(html, `<p class="q">${e(q)}</p>`) >= 1, `${d.id}/${b.parts[0]!.id}: its question prints`);
    }
    // (no slide's note prints twice: the cut slides' copies were the doubled notes of the old page)
    const says = [...html.matchAll(/<div class="say">([\s\S]*?)<\/div>/g)].map((m) => m[1]);
    assert.equal(new Set(says).size, says.length, `${d.id}: a note printed twice`);
  }
});

test('the page shows no picture of the retired 2D app, carries the app\'s own two faces, and no inline handler', async () => {
  const d = (await loadBuiltin('varices'))!;
  const html = handoutHTML(d, [], 'https://x.test/app/');
  assert.doesNotMatch(html, /<img|<figure|brand\/handout/);
  assert.match(html, /font-family: 'Inter'; [^}]*url\(https:\/\/x\.test\/app\/fonts\/inter-latin\.woff2\)/);
  assert.match(html, /font-family: 'Source Serif 4'; [^}]*source-serif-4-latin\.woff2/);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
  assert.match(html, /<button type="button" id="print" hidden>Print or save as PDF<\/button>/);
  assert.doesNotMatch(handoutHTML(d, [], 'https://x.test/a"b/'), /url\([^)]*"/, 'an odd address writes no font rule');
  // (the faces and ranges are fonts.css's own)
  const css = readFileSync('public/fonts/fonts.css', 'utf8');
  const faces = css.matchAll(/font-family: '(Inter|Source Serif 4)';[^}]*?src: url\(([\w-]+\.woff2)\)[^}]*?unicode-range: ([^;]+);/g);
  for (const m of faces) assert.ok(html.includes(`url(https://x.test/app/fonts/${m[2]}) format('woff2'); unicode-range: ${m[3]};`), m[2]);
});

test('a note\'s source sentences print apart, small, at the foot; the rest is what to say', () => {
  assert.deepEqual(splitSources('Source: Baveno VIII 4.6; AASLD 2024. Carvedilol is held. Sources: X 1.'), { say: 'Carvedilol is held.', sources: ['Baveno VIII 4.6; AASLD 2024', 'X 1'] });
  assert.deepEqual(splitSources('No source here.'), { say: 'No source here.', sources: [] });
});

test('the cover carries the title, the objectives and the outline; each block its slide number and minute; the quick check closes it', async () => {
  const d = (await loadBuiltin('hvpg'))!;
  const html = handoutHTML(d, [{ hvpg: 11.6 }]);
  assert.ok(html.includes(`<h1>${d.title}</h1>`));
  for (const o of d.objectives) assert.ok(html.includes(o.replace(/"/g, '&quot;')), o);
  for (const [q] of d.checks) assert.ok(html.includes(q.replace(/&/g, '&amp;').replace(/"/g, '&quot;')));
  assert.equal(minuteAt({ minutes: 20, slides: new Array(10) as never }, 5), 10);
  // (the full notes carry the number in the title line and the minute in the small line over it; the run sheet keeps its own number column, "Start" for the first slide)
  assert.match(part(html, 'full'), /<p class="kick">[^<]* · 0 min<\/p><h2><span class="hn n">1<\/span>/);
  assert.match(part(html, 'run'), /<span class="num n">1<\/span><span class="when">Start<\/span>/);
  assert.ok(!handoutHTML({ ...d, title: '<img src=x onerror=alert(1)>' }, []).includes('<img src=x'), 'a title is escaped');
  const mine = userDeck({ id: 'm1', title: 'Mine', summary: 's', steps: [{ title: 'One', preset: 'healthy', notes: 'n' }] } as never);
  assert.match(handoutHTML(mine, []), /Your script/);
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
  assert.ok(n >= 16, `the subscripts the talks carry today are all checked (${n})`);
  assert.equal(eqHTML([{ tag: 'mi', text: 'P', sub: 'portal vein' }, { tag: 'mo', text: '−' }, { tag: 'mi', text: 'P', sub: 'IVC' }]), 'P<sub>portal vein</sub> − P<sub>IVC</sub>');
  assert.equal(eqHTML([{ tag: 'mfrac', text: 'P ⋅ r / w', num: [{ tag: 'mi', text: 'P' }], den: [{ tag: 'mi', text: 'w' }] }]), 'P ⋅ r / w', 'a fraction with no subscript keeps its own reading');
});
