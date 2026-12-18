// The opening and the end of the printed Lecture notes (src/ui/deck/notes-end.ts, handout.ts), as the owner's brief of 14 Dec 2026 asks: the end of a chapter reads as a textbook's review.
//   1. no brace is left in anything the notes print: the Day talk's closing question printed "a portal flow of {pvFlow@fasting}" as written, because the summary, the aims and the
//      questions to close were never read through the readings' braces as a slide's words are;
//   2. each line of "In this chapter" carries the page its first block starts on, found after the sheets are laid (numberOutline);
//   3. a question is asked once: "More questions" never repeats a question of "Check what you remember" (Circulation printed two), and sameQuestion tells the same question from a near one;
//   4. the review's sizes all follow one scale (--e), which fitEnd sets, and its numbers, kickers and hairlines are the review's own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { CSS, handoutHTML } from '../src/ui/deck/handout.ts';
import { numberOutline, freshReadout, END_SCALES } from '../src/ui/deck/notes-end.ts';
import { sameQuestion } from '../src/ui/deck/same-question.ts';
import { Doc, el, para, all, type El } from './notes-wrap-dom.ts';
import { modelOf, PAPERS, parse } from './notes-model-dom.ts';
import { paginate } from '../src/ui/deck/notes-pages.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];

test('no brace of a reading is left in anything any talk prints, the cover and the review questions included', async () => {
  const bad: string[] = [];
  for (const id of IDS) {
    const d = (await loadBuiltin(id))!;
    const text = handoutHTML(d).replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ');
    for (const m of text.matchAll(/\{[^}]{1,40}\}/g)) bad.push(`${id}: ${m[0]}`);
  }
  assert.deepEqual(bad, [], 'read the words through plainText (handout.ts plain)');
});

test('a line of the running order carries the page of the block it starts at, and none where no block is found', () => {
  const doc = new Doc();
  const li = (at: string | null) => { const e = el(doc, 'li', '', 0, el(doc, 'span', 'rt', 0), el(doc, 'span', 'pg', 0)); if (at) e.setAttribute('data-at', at); return e; };
  const lines = [li('1'), li('5'), li('9'), li(null)];
  const rail = el(doc, 'nav', 'rail', 0, el(doc, 'ol', '', 0, ...lines));
  const head = (n: string) => { const hn = el(doc, 'span', 'hn n', 0); hn.text = n; return el(doc, 'section', 'slide', 0, el(doc, 'div', 'top', 0, el(doc, 'h2', '', 0, hn))); };
  const sheet = (...k: El[]) => el(doc, 'div', 'sheet', 0, el(doc, 'div', 'cols', 0, el(doc, 'div', 'col', 0, ...k)));
  const host = el(doc, 'div', 'sheets', 0, sheet(rail, head('1')), sheet(head('2'), head('3–4')), sheet(head('5')));
  numberOutline(host as unknown as HTMLElement);
  assert.deepEqual(lines.map((l) => l.children[1]!.textContent), ['1', '3', '', ''], 'block 5 is at page 3; block 9 and the line with none print no number');
  assert.ok(all(host).length > 0 && para(doc, '').tagName === 'p');
});

test('the review is set by one scale: every size of its questions, answers and kickers reads --e, and the scales go down from the largest', () => {
  for (const rule of ['.check .q', '.check .a', '.later .from']) {
    const at = CSS.lastIndexOf(`.full.paged ${rule} {`);
    assert.ok(at > 0, `${rule} is set for the sheets`);
    // (a head's size reads --e under a floor: max(<the scale's step>, calc(var(--e) ...)), tests/notes-heads.test.ts)
    assert.match(CSS.slice(at, CSS.indexOf('}', at)), /font-size: (?:max\([\d.]+pt, )?calc\(var\(--e\)/, `${rule} follows --e`);
  }
  assert.deepEqual([...END_SCALES], [...END_SCALES].sort((a, b) => b - a));
  assert.ok(END_SCALES.every((s) => s > 1 && s <= 1.3), 'type at most a third larger: a short review stands in its own type, it does not shout');
});

test('a question is asked once in the notes: More questions leaves out what Check what you remember asks, in any wording', async () => {
  assert.ok(sameQuestion('What HVPG defines clinically significant portal hypertension?', 'What HVPG defines clinically significant portal hypertension (CSPH)?'));
  assert.ok(sameQuestion('Which veins form the portal vein?', 'Which two veins join to form the portal vein?'));
  assert.ok(!sameQuestion('What is the normal portal pressure gradient?', 'What HVPG defines clinically significant portal hypertension?'));
  assert.ok(!sameQuestion('How is the HVPG calculated?', 'How is the HVPG measured and what does it not show in prehepatic disease?'), 'a short question is not the same as a long one that shares two words');
  const bad: string[] = [];
  const questions = (html: string): string[] => [...html.matchAll(/<p class="q">([^<]*)<\/p>/g)].map((m) => m[1]!);
  for (const id of IDS) {
    const html = handoutHTML((await loadBuiltin(id))!);
    const more = /<section class="check later">([\s\S]*?)<\/section>/.exec(html)?.[1] ?? '', close = /<section class="check">([\s\S]*?)<\/section>/.exec(html)?.[1] ?? '';
    const all = [...questions(more), ...questions(close)];
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => { if (sameQuestion(a, b)) bad.push(`${id}: "${a}" / "${b}"`); }));
  }
  assert.deepEqual(bad, [], 'a question of the end is printed once (handout.ts later)');
});

test('a question the notes answer is not printed first as a lone line of the slide: no case line repeats a question that prints with its answer', async () => {
  const bad: string[] = [];
  for (const id of IDS) {
    const html = handoutHTML((await loadBuiltin(id))!).replace(/<style>[\s\S]*?<\/style>/, '');
    const text = (re: RegExp, h: string): string[] => [...h.matchAll(re)].map((m) => m[1]!.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/\s+/g, ' ').trim());
    // (the review at the end asks a question in its own words, a question slide answers itself: only a question asked with its answer under the same slide is the one that repeats)
    const later = text(/<p class="q">([\s\S]*?)<\/p>/g, (html.split('<section class="check later">')[1] ?? '').split('</section>')[0]!);
    for (const sl of html.split('<section class="slide">').slice(1)) {
      const asked = [...text(/<p class="q">([\s\S]*?)<\/p>/g, sl.split('<section class="check')[0]!), ...later];
      for (const c of text(/<p class="case"[^>]*>([\s\S]*?)<\/p>/g, sl)) if (asked.some((q) => sameQuestion(q, c))) bad.push(`${id}: ${c.slice(0, 70)}`);
    }
  }
  assert.deepEqual(bad, [], 'a slide prompt whose answer prints is left out of "On screen" (handout.ts screenHTML)');
});

test('a reading is not printed under two slides in a row: the model that has not moved is told once, and again once it has', () => {
  const held = { last: [] as string[] }, r = (key: string, value: string) => ({ key, value, unit: 'mmHg' });
  const run = (...rows: ReturnType<typeof r>[]) => freshReadout(held, rows).map((x) => `${x.key}${x.value}`);
  assert.deepEqual(run(r('pv', '24'), r('ppg', '17')), ['pv24', 'ppg17']);
  assert.deepEqual(run(r('pv', '24'), r('asc', '5')), ['asc5'], 'the portal pressure was said on the slide before');
  assert.deepEqual(run(r('pv', '24'), r('asc', '5')), [], 'nothing moved');
  assert.deepEqual(run(r('pv', '23')), ['pv23'], 'it moved');
  assert.deepEqual(run(), [], 'a slide with none');
  assert.deepEqual(run(r('pv', '23')), ['pv23'], 'and says it again after a slide that said nothing');
});

test('every question the notes print is printed once: no question under a slide repeats another under a slide, in More questions or in Check what you remember', async () => {
  const bad: string[] = [];
  for (const id of IDS) {
    const html = handoutHTML((await loadBuiltin(id))!).replace(/<style>[\s\S]*?<\/style>/, '');
    const qs = [...html.matchAll(/<p class="q">([\s\S]*?)<\/p>/g)].map((m) => m[1]!.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").trim());
    qs.forEach((a, i) => qs.slice(i + 1).forEach((b) => { if (sameQuestion(a, b)) bad.push(`${id}: ${a.slice(0, 60)} | ${b.slice(0, 60)}`); }));
  }
  assert.deepEqual(bad, [], 'a question asked under its slide is left out of the review (handout.ts checks, later)');
});

// (a stand-in sheet: its height grows with the review's scale --e and air --g; `fixed` is what it holds besides the review)
const fakeSheet = (fixed: number, review: number, room = 1000) => {
  const vars: Record<string, string> = {};
  const col = { className: 'col', children: [] as unknown[], get scrollHeight() { return 0; }, clientHeight: room, style: { cssText: '' } };
  const check = { className: 'check', children: [] as unknown[] };
  const region = { className: 'cols', children: [col, check], style: { cssText: '' }, get scrollHeight() { return 0; }, clientHeight: room };
  const sheet = {
    className: 'sheet', children: [region], getAttribute: () => null, clientHeight: room,
    style: { setProperty: (k: string, v: string) => { vars[k] = v; }, removeProperty: (k: string) => { delete vars[k]; } },
    get scrollHeight() { return fixed + review * Number(vars['--e'] ?? 1) * (1 + 0.1 * (Number(vars['--g'] ?? 1) - 1)); },
    vars,
  };
  return sheet;
};

test('the chapter review is one size on every sheet it runs over, and its air opens only when it stands on one sheet alone (Sites 9 and 10, 14 Dec: two type sizes in one list)', async () => {
  const { fitEnd } = await import('../src/ui/deck/notes-end.ts');
  const a = fakeSheet(700, 250), b = fakeSheet(0, 400);
  fitEnd({ children: [a, b] } as unknown as HTMLElement);
  assert.equal(a.vars['--e'], b.vars['--e'], 'one scale for the whole review');
  assert.ok(Number(a.vars['--e']) <= 1.2, 'the scale the fuller sheet takes');
  assert.equal(b.vars['--g'], undefined, 'no extra air on the last sheet alone');
  const one = fakeSheet(0, 400);
  fitEnd({ children: [one] } as unknown as HTMLElement);
  assert.equal(one.vars['--e'], String(END_SCALES[0]));
  assert.ok(Number(one.vars['--g']) <= 1.5, 'air at most half as much again');
});

// A line of "In this chapter" printed no page when its section keys named no slide (Treatment, Varices) or its slide was the second of a joined block "5–6" (Kidney, 17 Dec).
test('every line of every talk\'s running order is given the page of the block it starts at', async () => {
  const bad: string[] = [];
  for (const id of IDS) {
    const rail = /<nav class="rail">[\s\S]*?<\/nav>/.exec(handoutHTML((await loadBuiltin(id))!))?.[0] ?? '';
    for (const m of rail.matchAll(/<li data-n="(\d+)"( data-at="\d+")?>/g)) if (!m[2]) bad.push(`${id}: line ${m[1]}`);
  }
  assert.deepEqual(bad, [], 'fix the keys of that section in the talk, or find the line by every slide of a joined block (handout.ts startOf)');
});

// An answer that ended in "Sources: Baveno VIII 7.19." printed the citation as words of the answer (eight talks, 17 Dec).
test('no printed answer or question carries its own "Sources:" line inside the words', async () => {
  const bad: string[] = [];
  for (const id of IDS) {
    const html = handoutHTML((await loadBuiltin(id))!);
    for (const m of html.matchAll(/<p class="[aq]">([^<]*\bSources?:[^<]*)</g)) bad.push(`${id}: ${m[1]!.slice(-50)}`);
  }
  assert.deepEqual(bad, [], 'answerHTML (handout.ts) sets the citation apart');
});

test('a review sheet that does not end the notes is filled to its whole foot, the colophon keeping room only on the last (Ascites p19)', () => {
  const ask = (i: number, words: number): string => `<li><span class="from">Section ${i}</span><p class="q">Which?</p><p class="a">${'An answer '.repeat(words)}</p></li>`;
  const asks = (words: number): string => Array.from({ length: 30 }, (_, i) => ask(i, words)).join('');
  for (const words of [7, 10, 25]) {
    const doc = new Doc();
    const root = parse(doc, `<section class="layout full"><section class="check later"><h2>More questions</h2><ol>${asks(words)}</ol></section><section class="foot"><p>Note.</p></section></section>`);
    const full = (function seek(e: El): El | undefined { return e.classList.contains('full') ? e : e.children.map(seek).find(Boolean); })(root)!;
    doc.parseInto = (e, html): void => e.replaceChildren(...parse(doc, html).children);
    doc.model = modelOf(PAPERS.letter, doc);
    doc.body.append(full);
    paginate(doc as unknown as Document, full as unknown as HTMLElement, { box: PAPERS.letter });
    const sheets = full.children[0]!.children, cols = sheets.map((s, i) => all(s).filter((e) => e.classList.contains('col')).map((c) => ({ i, c }))).flat();
    cols.forEach(({ i, c }, k) => {
      const next = cols[k + 1], li = next && all(next.c).find((e) => e.tagName === 'li');
      if (!li || i === sheets.length - 1) return;
      const free = c.clientHeight - c.children.reduce((a, x) => a + x.height, 0);
      assert.ok(free < li.height, `${words} words: sheet ${i + 1} ends ${Math.round(free)} px short while the next question is ${Math.round(li.height)} px`);
    });
  }
});
