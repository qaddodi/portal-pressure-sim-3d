// The per-screen split table (src/decks/screen-cuts.ts, made by scripts/gen-screen-cuts.mjs; Mohammad's ruling of 16 Dec: text never shrinks, slides split per screen): every cut names a
// slide its talk has, lays on (the page throws on a key with no slide), and a cut "words first" shows no data card on its earlier parts and the slide's card with its last words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { screenClassAt, screenCutsAt, plainWords, isBare, type ScreenClass, type ToolPart } from '../src/decks/screen-cuts.ts';
import { PAIR_WORDS, alignedParts } from '../src/decks/overlay/pair-words.ts';
import { CUTS, LARGE_CUTS } from '../src/decks/screen-cuts.generated.ts';
import { setWordsLarge, wordsLarge, WORDS_LARGE } from '../src/shared/words-size.ts';
import { readFileSync } from 'node:fs';
import { amendSplitPages, SPLIT_PAGES, partId, sentences } from '../src/decks/overlay.ts';
import { loadSource } from '../src/decks/source.ts';
import { toDeck } from '../src/decks/hp/deck.ts';
import { copiedOf, setCopied } from '../src/decks/hp/copied-of.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf, viewAt } from '../src/ui/deck/presenter-machine.ts';
import { dataKeys } from '../src/ui/cards/keep.ts';
import { caseOf } from '../src/decks/schema.ts';
import { UI } from '../src/ui/strings.generated.ts';
import inputs from './fixtures/screen-cut-inputs.json' with { type: 'json' };

test('each screen has the class it is decided at', () => {
  assert.equal(screenClassAt(402, 736), 'phone-short');
  assert.equal(screenClassAt(440, 736), 'phone-short');
  assert.equal(screenClassAt(402, 874), 'phone');
  assert.equal(screenClassAt(820, 1180), 'tablet-tall');
  assert.equal(screenClassAt(1180, 820), 'wide-short');
  assert.equal(screenClassAt(1440, 780), 'wide-short');
  assert.equal(screenClassAt(1440, 900), 'wide');
  assert.equal(screenClassAt(874, 402), null, 'a phone on its side has its own column');
  assert.deepEqual(screenCutsAt(null), {}, 'node reads the cuts every screen shares');
});

test('Large text reads its own cuts, keeps Normal size where no cut fits, and the stylesheet sizes the words by the same number', () => {
  const phone = screenCutsAt('phone');
  setWordsLarge(true);
  try {
    const large = screenCutsAt('phone');
    assert.ok(Object.keys(large).length > Object.keys(phone).length, 'larger words cut more slides');
    const plain = Object.keys(large).find((k) => large[k]!.plain)!;
    const [deck, id] = plain.split('/') as [string, string];
    assert.equal(plainWords(deck, id, 'phone'), true);
    assert.equal(large[plain]!.n, phone[plain]?.n ?? 1, 'a slide left at Normal size is cut as Normal cuts it');
  } finally { setWordsLarge(false); }
  assert.equal(wordsLarge(), false);
  const css = readFileSync(new URL('../src/ui/styles/app-04-presenter.css', import.meta.url), 'utf8');
  assert.ok(css.includes(`--words-k: ${WORDS_LARGE}; }`));
});

test('every cut of every class names a slide, lays on, and a words-first cut moves the card to the last part', async () => {
  let judged = 0, wordsFirst = 0;
  const tables = [...Object.entries(CUTS), ...Object.entries(LARGE_CUTS)] as [ScreenClass, Record<string, { n: number; cardLast?: true }>][];
  for (const [cls, cuts] of tables) {
    const decks = new Set(Object.keys(cuts).map((k) => k.split('/')[0]!));
    for (const id of decks) {
      await loadBuiltin(id);
      const keep = copiedOf(id), src = await loadSource(id, false);
      const table: Record<string, number> = { ...SPLIT_PAGES };
      for (const [k, c] of Object.entries(cuts)) if (k.startsWith(`${id}/`)) table[k] = Math.max(table[k] ?? 1, c.n);
      const last = new Set(Object.entries(cuts).filter(([k, c]) => k.startsWith(`${id}/`) && c.cardLast).map(([k]) => k));
      const cut = amendSplitPages(src, table, last);
      const deck = toDeck(cut);
      if (keep) setCopied(keep);
      const stops = stopsOf(deck), keys = dataKeys(deck, stops);
      for (const [k, c] of Object.entries(cuts)) {
        if (!k.startsWith(`${id}/`)) continue;
        const slide = k.slice(id.length + 1);
        const at = Array.from({ length: c.n }, (_, i) => stops.findIndex((s) => s.kind === 'slide' && s.slide.id === partId(slide, i)));
        assert.ok(at.every((i) => i >= 0), `${cls}: ${k} is cut into ${c.n} slides`);
        judged++;
        if (!c.cardLast) continue;
        wordsFirst++;
        for (const i of at.slice(0, -1)) {
          assert.equal(keys[i], null, `${cls}: ${k}, an earlier part holds no data card`);
          assert.equal(viewAt(stops, { stop: i, beat: 0 }).data, null, `${cls}: ${k}, an earlier part shows no data card`);
        }
        assert.ok(keys[at[at.length - 1]!], `${cls}: ${k}, the last part has the card`);
      }
    }
  }
  assert.ok(judged > 50, `${judged} cuts judged`);
  // (the table may hold no words-first cut, the drawings that follow their room giving the words theirs: the rule is held on a cut laid on here)
  if (!wordsFirst) {
    await loadBuiltin('ascites');
    const keep = copiedOf('ascites'), key = 'ascites/where';
    const deck = toDeck(amendSplitPages(await loadSource('ascites', false), { ...SPLIT_PAGES, [key]: 2 }, new Set([key])));
    if (keep) setCopied(keep);
    const stops = stopsOf(deck), keys = dataKeys(deck, stops);
    const at = [0, 1].map((i) => stops.findIndex((s) => s.kind === 'slide' && s.slide.id === partId('where', i)));
    assert.ok(at.every((i) => i >= 0), 'ascites/where is cut in two');
    assert.equal(viewAt(stops, { stop: at[0]!, beat: 0 }).data, null, 'the first part shows no data card');
    assert.ok(keys[at[1]!], 'the last part has the card');
  }
});

// (17 Dec, the iPhone pictures: Landmark trials 13 was cut into three slides for two sentences, the third with its source alone; a cut never has more parts than its slide has sentences)
test('no cut leaves a part with no sentence of its own', async () => {
  const empty: string[] = [];
  for (const [cls, cuts] of Object.entries(CUTS) as [ScreenClass, Record<string, { n: number; cardLast?: true; cardFirst?: true; tools?: readonly ToolPart[] }>][]) {
    for (const [k, c] of Object.entries(cuts)) {
      const [deck, id] = k.split('/') as [string, string];
      const s = (await loadSource(deck, false)).slides.find((x) => x.id === id) as { line?: unknown; visual?: unknown } | undefined;
      // (a summary table's words come first and its table parts have the title alone; a part that carries the rest of a card cut at a row has no sentence by design, and the words-first cut's last part holds the card with its title: the words go to the parts before it)
      const lead = c.tools ? c.tools.filter((t) => !isBare(t)).length : c.cardLast || c.cardFirst ? c.n - 1 : c.n;
      if (s?.visual === 'table' && c.cardLast) continue;
      if (typeof s?.line === 'string' && sentences(s.line).length < lead) empty.push(`${cls} ${k}: ${c.n} parts, ${sentences(s.line).length} sentences`);
    }
  }
  assert.deepEqual(empty, []);
});

// (17 Dec, Albumin 10 on a 440 x 736 phone: ATTIRE's card stood cut at its foot. A trial card that cannot stand whole is cut at a row onto two slides, its three labelled lines and then its
//  result; the two halves draw every row of the whole card between them, at full size)
test('a trial card cut at a row draws its labelled lines on the first slide and its result on the second', async () => {
  const { trialLayout, trialOf } = await import('../src/ui/charts/trial/model.ts');
  const meas = (s: string, size: number) => s.length * size * 0.5;
  const t = trialOf('attire')!;
  const all = trialLayout(t, 380, 13.8, meas, { verdict: 'no' }), who = trialLayout(t, 380, 13.8, meas, { verdict: 'no' }, { only: 'who' }), res = trialLayout(t, 380, 13.8, meas, { verdict: 'no' }, { only: 'result' });
  const words = (L: { texts: { t: string }[] }) => L.texts.map((x) => x.t);
  assert.ok(words(who).some((x) => x === 'Patients') && !words(who).some((x) => x.endsWith('%')), 'the first half: the labelled lines, no shares');
  assert.ok(words(res).some((x) => x.endsWith('%')) && !words(res).includes('Patients'), 'the second half: the shares and the result, no labelled lines');
  for (const x of words(all)) assert.ok(words(who).includes(x) || words(res).includes(x), `"${x}" is drawn on one of the two halves`);
  assert.ok(who.H < all.H && res.H < all.H);
  // (and the cut lays on: every part of a trial cut shows the trial and the rows the table names)
  const cut = Object.values(CUTS).flatMap((c) => Object.entries(c ?? {})).find(([, c]) => c.tools?.some((x) => x.kind === 'trial' && x.only));
  assert.ok(cut, 'some screen cuts a trial card at a row');
});

// (17 Dec, Ascites 6 and 7, Tipping 5: the fluid card is cut at a row onto two slides, the forces across the wall and then the day's rows; the criteria card's rows are shared out, each part its own rows)
test('a fluid card cut at a row draws the forces on the first slide and the day on the second, and a criteria card shares its rows', async () => {
  const { fluidFrame } = await import('../src/ui/charts/fluid/frame.ts');
  const { fluidOf } = await import('../src/ui/charts/fluid/model.ts');
  const { ctxOf } = await import('./charts-helpers.ts');
  const f = fluidOf({ hepLymph: 3.2, splLymph: 1.6, lymphCap: 4, lymphOver: 0.8, lymphBack: 0.3, lymphNet: 0.5 })!;
  const pic = 25 * (3.8 / 4), pii = 0.9 * 0.6 * pic;
  const forces = { pc: 15.2, pi: 5, out: 10.2, sigma: 0.4, pic, pii, pull: 0.4 * (pic - pii), sin: 18.4, cv: 7.8 };
  const draw = (only?: 'forces' | 'day') => fluidFrame(f, forces, ctxOf('light', 354), { window: true, forces: true, only });
  const words = (fr: ReturnType<typeof draw>) => fr.shapes.flatMap((s) => (s.k === 'text' ? [s.s] : []));
  const [all, wall, day] = [draw(), draw('forces'), draw('day')];
  assert.ok(words(wall).includes('Net filtration') && !words(wall).includes('Lymph formed'), 'the first half: the wall, no day rows');
  assert.ok(words(day).includes('Lymph formed') && !words(day).includes('Net filtration'), 'the second half: the day rows, no wall');
  for (const x of words(all)) assert.ok(words(wall).includes(x) || words(day).includes(x), `"${x}" is drawn on one of the two halves`);
  assert.ok(wall.h < all.h && day.h < all.h && wall.h + day.h >= all.h - 24, 'the halves are shorter than the card and together as tall as it');
  // (every cut that names a fluid or criteria card names all of it: both halves, or rows that run from 0 to the end with no gap)
  for (const cuts of Object.values(CUTS)) for (const c of Object.values(cuts ?? {})) {
    if (c.tools?.[0]?.kind === 'fluid') assert.deepEqual(c.tools.map((t) => (t.kind === 'fluid' ? t.only : '')), ['forces', 'day']);
    if (c.tools?.[0]?.kind === 'criteria') {
      const spans = c.tools.flatMap((t) => (t.kind === 'criteria' ? [t.span] : []));
      assert.equal(spans[0]![0], 0);
      spans.forEach((sp, i) => i && assert.equal(sp[0], spans[i - 1]![1], 'no row is dropped or shown twice'));
    }
  }
  assert.ok(!isBare({ kind: 'fluid', only: 'forces' }) && isBare({ kind: 'fluid', only: 'day', bare: true }) && isBare({ kind: 'trial', id: 'x', only: 'result' }));
});

// (17 Dec, Landmark trials 8, Pregnancy 5, Tips complete 15 on a 402 x 874 phone: a card that cannot be cut at a row stands whole on a part of its own, the words on the part before it)
test('a card that stands whole on its own part: the words, the caveat and the source and the buttons\' words stand on the part before it, the card part has the title, the buttons and the card', async () => {
  await loadBuiltin('landmark-trials');
  const src = await loadSource('landmark-trials', false);
  const key = 'landmark-trials/transfusion-arms', parts: ToolPart[] = [{ kind: 'card' }, { kind: 'card', bare: true }];
  const cut = amendSplitPages(src, { ...SPLIT_PAGES, [key]: 2 }, new Set([key]), new Set(), new Map([[key, parts]]));
  const [a, b] = [0, 1].map((i) => cut.slides.find((s) => s.id === partId('transfusion-arms', i)) as Record<string, any>);
  const whole = src.slides.find((s) => s.id === 'transfusion-arms') as Record<string, any>;
  assert.equal(a.line, whole.line, 'the words stand whole on the first part');
  assert.equal(a.caveat, whole.caveat); assert.equal(a.cite, whole.cite);
  assert.ok(a.cardLater, 'no card on the first part');
  assert.equal(b.line, '', 'the card part has no sentence of its own');
  assert.ok(!b.caveat && !b.cite, 'the caveat and the source stay under the words');
  assert.deepEqual(b.tool, whole.tool, 'the card is the slide\'s own, whole');
  assert.ok(Array.isArray(b.compare) && b.compare.every((o: Record<string, unknown>) => o.own || o.line === ''), 'the buttons on the card part say nothing');
  assert.ok(Array.isArray(a.compare) && a.compare.length === whole.compare.length, 'the buttons stand on the first part with their words');
  assert.ok(isBare(parts[1]!) && !isBare(parts[0]!));
  // (and the table cuts the three slides this way on the 402 x 874 phone)
  for (const k of ['pregnancy/scope', 'tips-complete/reduce', key]) assert.ok(CUTS.phone?.[k]?.tools?.some((t) => t.kind === 'card' && t.bare), `${k}: cut so on the phone`);
});

// (22 Dec, his pick: on a short Mac window the first-visit algorithm and its case's words stood on each other; the chart takes a slide of its own)
test('a case whose algorithm chart cannot stand beside its words on a short window says them first and shows the chart on the next slide', async () => {
  const cls = screenClassAt(1440, 780)!;
  for (const [id, slide] of [['stiffness', 'path'], ['carvedilol', 'first']] as const) {
    await loadBuiltin(id);
    const key = `${id}/${slide}`, c = CUTS[cls]![key]!;
    assert.ok(c?.cardLast && c.tools, `${cls}: ${key} is cut`);
    const src = await loadSource(id, false);
    const cut = amendSplitPages(src, { ...SPLIT_PAGES, [key]: c.n }, new Set([key]), new Set(), new Map([[key, c.tools!]]));
    const parts = Array.from({ length: c.n }, (_, i) => cut.slides.find((s) => s.id === partId(slide, i)) as Record<string, any>);
    const whole = src.slides.find((s) => s.id === slide) as Record<string, any>, last = parts[parts.length - 1]!;
    assert.equal(parts.slice(0, -1).map((p) => p.line).join(' '), sentences(whole.line).join(' '), `${key}: every sentence is said before the chart`);
    assert.ok(parts.slice(0, -1).every((p) => p.cardLater), `${key}: no chart beside the words`);
    assert.equal(last.line, '');
    assert.deepEqual(last.tool, whole.tool, `${key}: the chart is the slide's own, whole`);
    assert.ok(!last.cardLater);
  }
});

// (17 Dec, the short phone: a stent card cut into its side view and its loss chart, a forest card's trials shared out, a trial card's lines and result each on a part of their own after the words)
test('a stent card, a forest card or a trial card cut apart draws all of it between its parts, and lays on', async () => {
  const seen = { stent: 0, forest: 0, apart: 0 };
  for (const cuts of Object.values(CUTS)) for (const [k, c] of Object.entries(cuts ?? {})) {
    const [deck, id] = k.split('/') as [string, string];
    const tool = ((await loadSource(deck, false)).slides.find((x) => x.id === id) as { tool?: { ids?: string[] } } | undefined)?.tool;
    const parts = c.tools ?? [];
    if (parts[0]?.kind === 'stent') { seen.stent++; assert.deepEqual(parts.flatMap((t) => (t.kind === 'stent' ? t.show : [])), ['lumen', 'loss'], `${k}: both pictures of the stent card`); }
    if (parts[0]?.kind === 'forest') {
      seen.forest++;
      assert.deepEqual(parts.flatMap((t) => (t.kind === 'forest' ? t.ids : [])), tool?.ids, `${k}: every trial of the forest card, once, in order`);
    }
    if (c.cardLast && parts.some(isBare)) {
      seen.apart++;
      assert.ok(isBare(parts[parts.length - 1]!) && !isBare(parts[0]!), `${k}: words first, the card's parts last`);
    }
  }
  assert.ok(seen.stent && seen.forest && seen.apart, JSON.stringify(seen));
});

test('a trial card cut apart shows its card on its own parts and not on the words before them', async () => {
  await loadBuiltin('landmark-trials');
  const src = await loadSource('landmark-trials', false), key = 'landmark-trials/predesci-arms';
  const parts: ToolPart[] = [{ kind: 'card' }, { kind: 'trial', id: 'predesci', only: 'who', bare: true }, { kind: 'trial', id: 'predesci', only: 'result', bare: true }];
  const cut = amendSplitPages(src, { ...SPLIT_PAGES, [key]: 3 }, new Set([key]), new Set(), new Map([[key, parts]]));
  const at = [0, 1, 2].map((i) => cut.slides.find((s) => s.id === partId('predesci-arms', i)) as Record<string, any>);
  assert.deepEqual(at.map((s) => !!s.cardLater), [true, false, false], 'the card waits for its own parts');
  assert.deepEqual(at.slice(1).map((s) => s.tool.only), ['who', 'result']);
  assert.ok(at[0]!.caveat || at[0]!.cite, 'the source stands under the words');
});

// (17 Dec, Albumin 5 and Ascites LVP on a short phone: a card that plays with the first words stays on the first part and the later parts are the words alone)
test('a card that plays with the first words stays on the first part: the later parts show no card', async () => {
  await loadBuiltin('albumin');
  const src = await loadSource('albumin', false), key = 'albumin/tap';
  const cut = amendSplitPages(src, { ...SPLIT_PAGES, [key]: 2 }, new Set(), new Set(), new Map(), new Set([key]));
  const [a, b] = [0, 1].map((i) => cut.slides.find((s) => s.id === partId('tap', i)) as Record<string, any>);
  assert.ok(!a.cardLater && b.cardLater, 'the card on the first part only');
  assert.ok(a.line && b.line, 'each part says its sentences');
  assert.ok(Object.values(CUTS).some((c) => c?.[key]?.cardFirst), 'the table cuts it so on a screen');
});

// (17 Dec, Ascites LVP on a short phone: every part's buttons left each part too tall beside the card, so the buttons stand on the last part only)
test('a cut whose buttons stand on the last part only leaves the earlier parts without the compare row', async () => {
  await loadBuiltin('ascites');
  const src = await loadSource('ascites', false), key = 'ascites/lvp';
  const cut = amendSplitPages(src, { ...SPLIT_PAGES, [key]: 2 }, new Set(), new Set(), new Map(), new Set([key]), new Set([key]));
  const [a, b] = [0, 1].map((i) => cut.slides.find((s) => s.id === partId('lvp', i)) as Record<string, any>);
  assert.ok(!a.compare && Array.isArray(b.compare), 'the buttons on the last part only');
  assert.ok(Object.values(CUTS).some((c) => c?.[key]?.buttonsLast), 'the table cuts it so on a screen');
});

test('every slide that opens on a card has its own words and card walked on every class (the walk stopped on the card, 21 Dec)', async () => {
  const missing: string[] = [];
  for (const d of UI.decks) {
    // (a centred panel, a table or chart, has no words card beside a data card: the table never cut it)
    for (const s of (await loadSource(d.id, false)).slides.filter((x) => caseOf(x as Parameters<typeof caseOf>[0]) && !(x as { visual?: string }).visual)) {
      for (const [cls, walked] of Object.entries(inputs as Record<string, Record<string, unknown>>)) {
        if (!Object.keys(walked).some((k) => k === `${d.id}/${s.id}` || k.startsWith(`${d.id}/${s.id}-`))) missing.push(`${cls} ${d.id}/${s.id}`);
      }
    }
  }
  assert.deepEqual(missing, [], 'a case slide the walk never measured past its case card is never cut: node scripts/card-drift-probe.mjs <size> --cases, then gen-screen-cuts --walks <dir> --merge');
});

test('a trial pair cut one trial a part puts each sentence beside its own trial (PAIR_WORDS), and the source with the last words', async () => {
  const pairs: string[] = [];
  for (const d of UI.decks) {
    for (const s of (await loadSource(d.id, false)).slides) {
      const tool = (s as { tool?: { kind?: string; ids?: string[] } }).tool;
      if (tool?.kind !== 'trialpair') continue;
      const key = `${d.id}/${s.id}`, own = PAIR_WORDS[key], said = sentences(String(s.line));
      pairs.push(key);
      assert.ok(own, `${key} is a pair of trials: say which sentences stand beside which (PAIR_WORDS)`);
      assert.deepEqual(Object.keys(own).sort(), [...(tool.ids ?? [])].sort(), `${key}: every trial of the pair has an entry`);
      assert.deepEqual(Object.values(own).flat().sort(), said.map((_, i) => i), `${key}: every sentence stands beside exactly one trial`);
    }
  }
  assert.ok(pairs.length >= 7);
  const src = await loadSource('landmark-trials', false), key = 'landmark-trials/groszmann';
  const parts = alignedParts(key, [{ kind: 'trial', id: 'groszmann' }, { kind: 'trial', id: 'predesci' }]);
  const cut = amendSplitPages(src, { ...SPLIT_PAGES, [key]: 2 }, new Set(), new Set(), new Map([[key, parts]]));
  const [a, b] = [cut.slides.find((x) => x.id === 'groszmann')!, cut.slides.find((x) => x.id === 'groszmann-2')!];
  assert.equal(a.line, src.slides.find((x) => x.id === 'groszmann')!.line, 'the timolol trial has both sentences, they are about it');
  assert.equal(b.line, '', 'PREDESCI stands with its card alone');
  assert.equal((a as { cite?: string }).cite, 'Baveno VIII 3.16', 'the source stays with the words it backs');
  assert.equal((b as { cite?: string }).cite, undefined);
});
