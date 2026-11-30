// The printed and PDF speaker notes (src/ui/deck/handout.ts; redesign of 29 Nov 2026, docs/handouts.md). The page is written from the talk the app plays when Print is pressed, so
// nothing on it can be older than the slides: these tests hold that for every talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { NOTES_FIGURES } from '../src/ui/deck/notes-figures.generated.ts';
import { handoutHTML, lineText, splitSources, blocksOf, minuteAt, CSS } from '../src/ui/deck/handout.ts';
import { SPLIT_PAGES } from '../src/decks/overlay.ts';
import { userDeck } from '../src/ui/deck/user-deck.ts';
import { listFiles } from '../scripts/pwa.mjs';
import type { Deck } from '../src/decks/schema.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const all = async (): Promise<Deck[]> => Promise.all(IDS.map(async (id) => (await loadBuiltin(id))!));
const count = (s: string, sub: string) => s.split(sub).length - 1;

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

test('the page shows only the app\'s own figures (one per slide that has one, from notes/), carries the app\'s own two faces, and no inline handler', async () => {
  const d = (await loadBuiltin('varices'))!;
  const html = handoutHTML(d, [], 'https://x.test/app/');
  assert.doesNotMatch(html, /brand\/handout/, 'no picture of the retired 2D app');
  const imgs = [...html.matchAll(/<img src="([^"]+)"/g)].map((m) => m[1]!);
  const want = blocksOf(d).map((b) => b.parts[0]!.id).filter((id) => NOTES_FIGURES.varices?.includes(id));
  assert.ok(want.length > 0, 'the varices talk has its pictures');
  // (the opening carries the talk's first figure, large, then one per slide)
  assert.deepEqual(imgs, [want[0]!, ...want].map((id) => `https://x.test/app/notes/varices/${id}.webp`), 'one picture per slide that has one, in order');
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
  assert.match(html, /<span class="num n">1<\/span><span class="when">At 0 min<\/span>/);
  assert.ok(!handoutHTML({ ...d, title: '<img src=x onerror=alert(1)>' }, []).includes('<img src=x'), 'a title is escaped');
  const mine = userDeck({ id: 'm1', title: 'Mine', summary: 's', steps: [{ title: 'One', preset: 'healthy', notes: 'n' }] } as never);
  assert.match(handoutHTML(mine, []), /Your script/);
});

test('the print rules: no block breaks across a page, any paper size, ink on white with the panel kept', () => {
  assert.match(CSS, /\.slide \{[^}]*break-inside: avoid/);
  assert.match(CSS, /@page \{ margin: [^}]*\}/);
  assert.doesNotMatch(CSS, /@page \{[^}]*size:/, 'the paper is the reader\'s (Letter or A4)');
  assert.match(CSS, /print-color-adjust: exact/);
});

const CORE = ['circulation', 'hvpg', 'stiffness', 'varices', 'carvedilol', 'variceal-bleed', 'next-bleed', 'tips-candidacy', 'tips-complete', 'ascites', 'encephalopathy', 'recompensation'];

test('a talk with pictures has one for every slide the author wrote, the core twelve all have them, and the list the page reads is the files on disk', async () => {
  for (const d of await all()) {
    const ids = blocksOf(d).map((b) => b.parts[0]!.id);
    if (!NOTES_FIGURES[d.id] && !CORE.includes(d.id)) continue;
    const missing = ids.filter((id) => !existsSync(`public/notes/${d.id}/${id}.webp`));
    assert.deepEqual(missing, [], `${d.id}: slides with no picture (node scripts/capture-notes-figures.mjs ${d.id})`);
    assert.deepEqual(NOTES_FIGURES[d.id], ids, `${d.id}: notes-figures.generated.ts is behind the files (node scripts/notes-figures-index.mjs)`);
  }
});

test('the notes pictures stay out of the offline list (asked for only when a person prints)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pwa-'));
  mkdirSync(join(dir, 'notes/hvpg'), { recursive: true }); mkdirSync(join(dir, 'brand'), { recursive: true });
  for (const f of ['index.html', 'brand/icon-192.png', 'notes/hvpg/route.webp']) writeFileSync(join(dir, f), 'x');
  assert.deepEqual(listFiles(dir), ['brand/icon-192.png', 'index.html']);
});
