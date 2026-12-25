#!/usr/bin/env node
// The per-screen split table (src/decks/screen-cuts.generated.ts; review 16 Dec, lane 23, root cause A; Mohammad's ruling of 16 Dec: text never shrinks, a slide whose cards do not fit at
// full type is split, decided per screen from a model). For each class of screen and each teaching slide: the words card's height at full type from the slide's own words
// (scripts/text/words-model.ts), the rows that are not words and the data card's full height from a walk at that class's screens (scripts/card-drift-probe.mjs, the recorded height
// taken back out of its zoom), the pair laid out by the planner (ui/layout/plan.ts) at the class's smallest screen. A slide whose pair does not fit is cut by sentences into the fewest
// slides that fit (decks/overlay.ts amendSplitPages, the cut the page lays on); where no cut of the words fits beside the card, the words come first and the card stands on the part with
// the last words (`cardLast`, the coordinator's call of 16 Dec). A slide whose data card alone is past its room is listed: a cut of the words cannot help it (its card is cut by rows).
//   node scripts/gen-screen-cuts.mjs --walks <dir> [--merge]   the walk inputs (tests/fixtures/screen-cut-inputs.json) from <dir>/<size>.jsonl, then the table
//   node scripts/gen-screen-cuts.mjs                 the table from the inputs
//   node scripts/gen-screen-cuts.mjs --check         exit 1 when the table is not the one the inputs make
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadBuiltin } from '../src/decks/registry.ts';
import { loadSource } from '../src/decks/source.ts';
import { toDeck } from '../src/decks/hp/deck.ts';
import { copiedOf, setCopied } from '../src/decks/hp/copied-of.ts';
import { amendSplitPages, buttonsOnEveryPart, SPLIT_PAGES, partId, sentences } from '../src/decks/overlay.ts';
import { isBare } from '../src/decks/screen-cuts.ts';
import { alignedParts } from '../src/decks/overlay/pair-words.ts';
import { planLayout, widthOf } from '../src/ui/layout/plan.ts';
import { trialLayout, trialOf as trialById } from '../src/ui/charts/trial/model.ts';
import { forestLayout } from '../src/ui/charts/forest/model.ts';
import { slideType } from '../src/ui/charts/type.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { fluidFrame } from '../src/ui/charts/fluid/frame.ts';
import { fluidOf } from '../src/ui/charts/fluid/model.ts';
import { criteriaRows } from '../src/ui/charts/criteria/rows.ts';
import { deviceClass } from '../src/ui/layout/device.ts';
import { textWidth } from './text/measure.ts';
import { wordsHeight, wordsSheet } from './text/words-model.ts';
import { WORDS_LARGE } from '../src/shared/words-size.ts';
import { wordsInOf } from './card-model-lib.mjs';

/** @typedef {import('../src/decks/screen-cuts.ts').ToolPart} ToolPart */
/** @typedef {Extract<ToolPart, { kind: 'trial' }>} TrialPart */

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const INPUTS = root('tests/fixtures/screen-cut-inputs.json'), OUT = root('src/decks/screen-cuts.generated.ts');
/** Each class, decided at its smallest screen (css px), from the walks of its screens (a card's height is the tallest any of them drew). */
export const CLASSES = {
  'phone-short': { vp: [402, 736], walks: ['iphone', 'iphone-short'] },
  // (a tall phone is the home-screen app, the screen's own safe areas inside the page: an iPhone 18 Pro's, as tests/teach-card-room.test.ts holds it)
  phone: { vp: [402, 874], walks: ['iphone'], safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  'tablet-tall': { vp: [820, 1180], walks: ['ipad-portrait'] },
  'wide-short': { vp: [1180, 780], walks: ['ipad', 'mac-short'] },
  wide: { vp: [1440, 900], walks: ['mac'] },
};
const WORD_BLOCKS = new Set(['pz-tabname', 'pz-sitetab', 'dk-tabgap', 'pz-h', 'pz-line', 'pz-vars', 'pz-caveat', 'pz-cite']);
// (the rows the cut gives the first part only, and the last part only: decks/overlay.ts FIRST and LAST)
const FIRST_BLOCKS = new Set(['pz-eq', 'dp-eqnote', 'pz-int', 'pz-lapse']), LAST_BLOCKS = new Set(['pz-abg', 'pz-wi', 'pz-prail-box', 'pz-study-ask', 'pz-rl']);
const num = (v) => (v === '' || v == null ? 1 : Number(v));
const r1 = (x) => Math.round(x * 10) / 10;
const MAX_N = 5;
// (px a pair may stand over its room in the model before it counts as past it: a walked page differed by 6 px from the model's room at one knife edge, 17 Dec, ascites/lymph on 440 x 736)
const SLACK = 6;
// (a criteria card: what is round its rows (header, padding), the lead and rule band, the verdict band, and a margin on each part; px at 13 px type, from the cards walked)
const CRIT_AROUND = 56, CRIT_TOP = 30, CRIT_FOOT = 36, CRIT_SAFE = 8;

/** A walk's records, a re-walk of some decks (<size>-re.jsonl) standing in for those decks. */
function walkRows(dir, size) {
  const read = (f) => (existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l)) : []);
  const merged = existsSync(`${dir}/${size}-m.jsonl`) ? `${dir}/${size}-m.jsonl` : `${dir}/${size}.jsonl`;
  const re = read(`${dir}/${size}-re.jsonl`), redone = new Set(re.map((r) => r.deck));
  return [...read(merged).filter((r) => !redone.has(r.deck)), ...re];
}

/** The inputs the table is made from, per class and walked slide: the rows that are not words, a tab, the key's rise, the data card (id, full height). */
function inputsFrom(dir, prev = {}) {
  const out = {};
  for (const [cls, { walks }] of Object.entries(CLASSES)) {
    const by = {};
    for (const size of walks) for (const r of walkRows(dir, size)) {
      const w = r.cards?.find((c) => c.slot === 'words' && c.id === 'teach'), d = r.cards?.find((c) => c.slot === 'data');
      if (!w || !r.landed) continue;
      const wz = num(w.vars?.['--pz-fit']);
      const rows = w.blocks.filter((b) => !WORD_BLOCKS.has(b.cls.split(' ')[0])).map((b) => [b.cls.split(' ')[0], r1((b.h + b.mt + b.mb) / wz)]);
      const padB = w.pad[2], dataH = d ? r1(d.h / num(d.vars?.['--pz-fit'])) : 0;
      const at = `${r.deck}/${r.slide}`, had = by[at];
      const rowSum = (x) => x.rows.reduce((a, b) => a + b[1], 0);
      const mine = { rows, tab: w.blocks.some((b) => b.cls.startsWith('dk-tabgap')), padB, data: d ? { id: d.id, h: dataH } : null };
      // (a slide walked on two screens, or at two beats: the taller of each)
      if (!had) { by[at] = mine; continue; }
      if (rowSum(mine) > rowSum(had)) { had.rows = mine.rows; had.tab = mine.tab; }
      had.padB = Math.max(had.padB, mine.padB);
      if (mine.data && (!had.data || mine.data.h > had.data.h)) had.data = mine.data;
    }
    // (--merge: a re-walk of some slides replaces just those; the rest stand as recorded)
    out[cls] = Object.fromEntries(Object.entries({ ...prev[cls], ...by }).sort(([a], [b]) => (a < b ? -1 : 1)));
  }
  return out;
}


// (the fluid card's two halves drawn in node at a class's card width, with made-up numbers: its height does not follow them, the card is laid out for its widest figures)
const FLUID_F = fluidOf({ hepLymph: 3.2, splLymph: 1.6, lymphCap: 4, lymphOver: 0.8, lymphBack: 0.3, lymphNet: 0.5 });
const FLUID_PIC = 25 * (3.8 / 4), FLUID_PII = 0.9 * 0.6 * FLUID_PIC;
const FLUID_FORCES = { pc: 15.2, pi: 5, out: 10.2, sigma: 0.4, pic: FLUID_PIC, pii: FLUID_PII, pull: 0.4 * (FLUID_PIC - FLUID_PII), sin: 18.4, cv: 7.8 };
const fluidDrawn = (W, w, h, only) => fluidFrame(FLUID_F, FLUID_FORCES, { w: W, pal: paletteOf('light'), type: slideType(w, h, deviceClass(w, h)), look: 'light' }, { window: true, forces: true, only }).h;
/** The criteria card's rows' weights (lines each takes at the card's width, a live row or a row with a note one more), and the cut of 2 or 3 contiguous parts that makes the tallest part shortest. */
const rowWeights = (tool, W, size) => criteriaRows(tool).map((r) => Math.max(1, Math.ceil(textWidth(r.text, { family: 'ui', weight: 500, size }) / (W * 0.6))) + (r.key || r.note ? 1 : 0));
function criteriaSpans(weights, n) {
  const L = weights.length;
  let best = /** @type {{ top: number, parts: number[][] } | null} */ (null);
  const walk = (from, left, acc) => {
    if (left === 1) { const w = weights.slice(from).reduce((a, b) => a + b, 0), parts = [...acc, [from, L]], top = Math.max(...parts.map(([a, b]) => weights.slice(a, b).reduce((x, y) => x + y, 0))); if (!best || top < best.top) best = { top, parts }; void w; return; }
    for (let i = from + 1; i <= L - (left - 1); i++) walk(i, left - 1, [...acc, [from, i]]);
  };
  walk(0, n, []);
  return best?.parts ?? null;
}

const decksCache = new Map(), sources = new Map();
const sourceOf = async (id) => { if (!sources.has(id)) sources.set(id, await loadSource(id, false)); return sources.get(id); };
/** Fields of a slide that play its data card with its first words (ui/cards/keep.ts OWN). */
const PLAYS = ['procedure', 'lapse', 'cath', 'monitor', 'vignette', 'question', 'hold', 'visual'];
const deckOf = async (id) => { if (!decksCache.has(id)) decksCache.set(id, await loadBuiltin(id)); return decksCache.get(id); };

/** The slide's parts as the page would show them cut into `n` (words first when `last`): the Slide of each part, from the deck cut that way. */
async function partsOf(deckId, slideId, n, last, each = false, tools = /** @type {readonly ToolPart[] | null} */ (null), first = false, btnLast = false) {
  const key = `${deckId}/${slideId}`, keep = copiedOf(deckId);
  const cut = amendSplitPages(await sourceOf(deckId), { ...SPLIT_PAGES, [key]: n }, last ? new Set([key]) : new Set(), each ? new Set([key]) : new Set(), tools ? new Map([[key, tools]]) : new Map(), first ? new Set([key]) : new Set(), btnLast ? new Set([key]) : new Set());
  const deck = toDeck(cut);
  // (toDeck records the cut it was given as the deck's copy; the deck the page reads is put back)
  if (keep) setCopied(keep);
  return Array.from({ length: n }, (_, i) => deck.slides.find((s) => s.id === partId(slideId, i)));
}

/** The table for one class: the cut of each slide whose pair does not fit at full type, and the slides whose data card alone is past its room. */
async function cutsFor(cls, inputs, linek = 1) {
  const [w, h] = CLASSES[cls].vp, vp = { w, h, safe: CLASSES[cls].safe ?? { top: 0, right: 0, bottom: 0, left: 0 } }, sheet = wordsSheet(vp, linek);
  const cuts = {}, alone = [];
  let slack = 0;
  const fits = (wordsH, data) => {
    // (a data card keeps its size, as the page does: ui/cards/keeps-size.ts; what it lacks comes off the figure's floor, plan.ts FIG_GIVE)
    const p = planLayout(vp, [{ id: 'teach', slot: 'words', h: wordsH + slack }, ...(data ? [{ id: data.id, slot: /** @type {const} */ ('data'), h: data.h, keeps: true, hold: true }] : [])]);
    return { ok: p.overflow.length === 0 && !p.short, p };
  };
  // (the slides walked, by the slide they are parts of: a slide SPLIT_PAGES already cuts is judged as a whole)
  const bases = new Map();
  for (const at of Object.keys(inputs)) {
    const [deckId, id] = at.split('/');
    const base = SPLIT_PAGES[`${deckId}/${id.replace(/-\d+$/, '')}`] ? id.replace(/-\d+$/, '') : id;
    const k = `${deckId}/${base}`;
    if (!bases.has(k)) bases.set(k, []);
    bases.get(k).push(inputs[at]);
  }
  // (a pair of trials cut one trial a part stands as tall as the tallest single-trial card walked on this class)
  let trialH = 0;
  const trialOf = new Map();
  for (const [at, x] of Object.entries(inputs)) {
    const [d, id] = at.split('/'), tool = (await sourceOf(d)).slides.find((s) => s.id === id.replace(/-\d+$/, ''))?.tool;
    if (!x.data || tool?.kind !== 'trial') continue;
    trialH = Math.max(trialH, x.data.h);
    trialOf.set(tool.id, Math.max(trialOf.get(tool.id) ?? 0, x.data.h));
  }
  // (a trial card's height from its drawing, at this class's width and chart type (charts/trial/model.ts trialLayout, measured with the page's faces), and what the card adds round it,
  //  the header and the padding, from the trial cards walked on this class: a trial cut at a row is a card no walk has seen)
  const meas = (t, size, weight) => textWidth(t, { family: 'ui', weight, size });
  const TW = widthOf(vp) - 32, TF = slideType(w, h, deviceClass(w, h)).sm;
  const drawn = (id, only) => { const t = trialById(id); return t ? trialLayout(t, TW, TF, meas, { verdict: 'no' }, { only }).H : 0; };
  const adds = [];
  for (const [at, x] of Object.entries(inputs)) {
    const [d, id] = at.split('/'), tool = (await sourceOf(d)).slides.find((s) => s.id === id.replace(/-\d+$/, ''))?.tool;
    if (x.data && tool?.kind === 'trial' && drawn(tool.id)) adds.push(x.data.h - drawn(tool.id));
  }
  const around = adds.length ? adds.sort((a, b) => a - b)[Math.floor(adds.length / 2)] : 46;
  const trialCard = (id, only) => around + drawn(id, only);
  for (const [key, walked] of bases) {
    const [deckId, slideId] = key.split('/');
    const deck = await deckOf(deckId);
    if (!deck?.slides.some((s) => s.id === slideId)) continue;
    const k = SPLIT_PAGES[key] ?? 1;
    // (a part's rows: the first part's on every part but the last, which has the controls and the rest of the last part's)
    const first = walked[0], lastIn = walked[walked.length - 1];
    const rowsAll = [...first.rows.filter(([c]) => !LAST_BLOCKS.has(c)), ...lastIn.rows.filter(([c]) => LAST_BLOCKS.has(c))];
    // (the compare row stands on every part where each button has its words to share: his pick of 17 Dec, overlay.ts buttonsOnEveryPart)
    const slide0 = (await sourceOf(deckId)).slides.find((s) => s.id === slideId) ?? {};
    let spread = buttonsOnEveryPart(slide0), buttonsLast = false;
    const rowsOf = (i, n) => rowsAll.filter(([c]) => !(i > 0 && FIRST_BLOCKS.has(c)) && !(i < n - 1 && LAST_BLOCKS.has(c) && !(spread && !buttonsLast && c === 'pz-abg'))).map(([, hh]) => hh);
    const data = walked.map((x) => x.data).filter(Boolean).sort((a, b) => b.h - a.h)[0] ?? null;
    // (a fluid card's half is what the frame draws at this width plus what the slide's card adds round it; a criteria card's part shares the card's rows by the lines each takes,
    //  the lead and the rule on the first part, the verdict on the last; the walk of the cut slides is the proof, 17 Dec)
    const tool0 = (await sourceOf(deckId)).slides.find((x) => x.id === slideId)?.tool;
    // (the fluid and criteria cards: judged with a margin, the walked page of one stood 6 px past the model at a knife edge)
    slack = tool0?.kind === 'fluid' || tool0?.kind === 'criteria' ? SLACK : 0;
    const partHeight = (t, i, n) => {
      if (!data) return 0;
      if (t.kind === 'card') return data.h;
      if (t.kind === 'trial') return trialCard(t.id, t.only);
      // (a forest card's rows at this width, and what the slide's card adds round them, from the whole card walked on this class)
      if (t.kind === 'forest') { const H = (ids) => forestLayout(ids.map((id) => trialById(id)), TW, TF, meas).H; return data.h - H(tool0.ids) + H(t.ids); }
      // (the stent card's side view, 204 px of a 383 px card walked on the short phone, and its loss chart, 237: each with the card's header)
      if (t.kind === 'stent') return data.h * (t.show[0] === 'lumen' ? 0.55 : 0.64);
      if (t.kind === 'fluid') return data.h - fluidDrawn(widthOf(vp) - 32, w, h) + fluidDrawn(widthOf(vp) - 32, w, h, t.only);
      const wts = rowWeights(tool0, widthOf(vp) - 32, TF), tot = wts.reduce((a, b) => a + b, 0), mine = wts.slice(t.span[0], t.span[1]).reduce((a, b) => a + b, 0);
      const top = tool0?.lead || tool0?.rule ? CRIT_TOP : 0, foot = tool0?.verdict ? CRIT_FOOT : 0;
      const rowsH = data.h - CRIT_AROUND - top - foot;
      return CRIT_AROUND + (i === 0 ? top : 0) + (i === n - 1 ? foot : 0) + rowsH * (mine / tot) + CRIT_SAFE;
    };
    const judge = async (n, last, each = false, tools = /** @type {readonly ToolPart[] | null} */ (null), cardFirst = false) => {
      const parts = await partsOf(deckId, slideId, n, last, each, tools, cardFirst, buttonsLast);
      if (parts.some((p) => !p)) return { ok: false, hs: [] };
      // (a part with no sentence of its own is never a cut, but the last of words-first parts: the words, then the card with its title, his pick of 17 Dec)
      if (/** @type {NonNullable<(typeof parts)[number]>[]} */ (parts).some((p, i) => typeof p.line === 'string' && !p.line.trim() && !(tools?.[i] && isBare(tools[i])) && !((last || cardFirst) &&
        i === n - 1) && !(last && slide0.visual === 'table' && i > 0))) return { ok: false, hs: [] };
      const hs = [];
      for (let i = 0; i < n; i++) {
        const inp = i === n - 1 ? lastIn : first, s = parts[i];
        const base = { ...(await wordsInOf(deck, s)), rows: rowsOf(i, n), tab: inp.tab, keyRise: Math.max(0, inp.padB - sheet.padB) };
        const wh = wordsHeight(base, vp, sheet);
        if (process.env.CUT_BLOCKS === key) console.log(key, n, i, JSON.stringify(wh.blocks), JSON.stringify(base.lines));
        hs.push(wh.h);
      }
      // (one trial a part: that trial's own card where it was walked on its own slide, else the tallest trial card)
      const ids = (await sourceOf(deckId)).slides.find((s) => s.id === slideId)?.tool?.ids ?? [];
      const card = (i) => (tools?.[0].kind === 'trial' ? { id: data.id, h: trialCard(/** @type {TrialPart} */ (tools[i]).id, /** @type {TrialPart} */ (tools[i]).only) } : tools ? {
        id: data.id, h: partHeight(tools[i], i, tools.length) } : each ? { id: data.id, h: trialOf.get(ids[Math.min(i, ids.length - 1)]) ?? trialH } : data);
      // (a height that is not a number would pass every comparison: the table is never made from one)
      if (hs.some((x) => !Number.isFinite(x))) throw new Error(`${deckId}/${slideId}: a part's words height is ${hs.join('/')}`);
      const ok = hs.every((hh, i) => fits(hh, (last && i < n - 1 && !(tools && tools[i].kind !== 'card')) || (cardFirst && i > 0) ? null : card(i)).ok);
      return { ok, hs };
    };
    if ((await judge(k, false)).ok) continue;
    const copied0 = (await sourceOf(deckId)).slides.find((s) => s.id === slideId);
    const tkind = copied0?.tool?.kind, tids = tkind === 'trialpair' ? copied0.tool.ids ?? [] : tkind === 'trial' ? [copied0.tool.id] : [];
    if (data && tids.length && tids.every((id) => trialById(id))) {
      // (a slide of trials that does not fit whole: one trial a part (a pair read across), and a trial still past its room beside the fewest words, with the figure's give spent,
      //  cut at a row onto two slides: its three labelled lines, then its result (the coordinator's call of 17 Dec: text never shrinks, the card is cut at a row). screen-cuts.ts `tools`)
      const whole = alignedParts(key, tids.map((id) => ({ kind: 'trial', id })));
      const tall = (id) => fits(0, { id: data.id, h: trialCard(id) }).p.overflow.includes(data.id) || !fits(120, { id: data.id, h: trialCard(id) }).ok;
      const tools = alignedParts(key, tids.flatMap((id) => (tall(id) ? [{ kind: 'trial', id, only: 'who' }, { kind: 'trial', id, only: 'result' }] : [{ kind: 'trial', id }])));
      const pick = tools.length > 1 ? tools : null;
      if (process.env.CUT_DEBUG === key) console.log(key, 'trials', tids.map((id) => `${id} ${trialCard(id)} (${trialCard(id, 'who')} + ${trialCard(id, 'result')})`).join(', '), 'around', around, JSON.stringify(pick));
      // (a trial that stands whole beside no cut of the words is cut at a row too: words first, never smaller)
      const rowCut = alignedParts(key, tids.flatMap((id) => [{ kind: 'trial', id, only: 'who' }, { kind: 'trial', id, only: 'result' }]));
      let wordsFit = false;
      if (!pick) for (let n = k + 1; n <= MAX_N && !wordsFit; n++) wordsFit = (await judge(n, false)).ok;
      const tries = pick ? [pick, ...(JSON.stringify(pick) === JSON.stringify(rowCut) ? [] : [rowCut])] : wordsFit ? [] : [rowCut];
      let done = false;
      for (const t of tries) {
        if (t === whole && tkind !== 'trialpair') continue;
        const j = await judge(t.length, false, false, t);
        // (the row cut added for the words is taken only where it lets them stand: elsewhere the trial stays whole)
        if (!j.ok && (t !== tries[tries.length - 1] || t !== pick)) continue;
        cuts[key] = { n: t.length, tools: t };
        if (!j.ok) alone.push({ at: key, words: true });
        done = true;
        break;
      }
      if (done) continue;
    }
    // (a fluid card's two halves, or a criteria card's rows in two or three parts, one a slide, where the card alone is past its room or no cut of the words fits beside it)
    const rowCut = async () => {
      const cands = /** @type {ToolPart[][]} */ ([]);
      if (tool0?.kind === 'fluid' && tool0.window && tool0.forces) cands.push([{ kind: 'fluid', only: 'forces' }, { kind: 'fluid', only: 'day' }]);
      // (a slide that plays its card with its first words, a question: its parts are not the card's to share)
      const plays0 = PLAYS.some((f) => (copied0 ?? {})[f]);
      if (!plays0 && tool0?.kind === 'stent' && tool0.show?.includes('lumen') && tool0.show.includes('loss')) cands.push([{ kind: 'stent', show: ['lumen'] }, { kind: 'stent', show: ['loss'] }]);
      if (!plays0 && tool0?.kind === 'forest' && (tool0.ids ?? []).length >= 2 && (tool0.ids ?? []).every((id) => trialById(id))) { const h = Math.ceil(tool0.ids.length / 2); cands.push([{ kind: 'forest', ids: tool0.ids.slice(0, h) }, { kind: 'forest', ids: tool0.ids.slice(h) }]); }
      if (tool0?.kind === 'criteria') for (const n of [2, 3]) { const sp = criteriaRows(tool0).length >= n ? criteriaSpans(rowWeights(tool0, widthOf(vp) - 32, TF), n) : null;
        if (sp) cands.push(sp.map((span) => ({ kind: 'criteria', span: /** @type {[number, number]} */ (span) }))); }
      // (a slide with fewer sentences than parts leaves its last parts bare: the card's rest with the title, as a trial's result part is)
      const said = sentences(String((await sourceOf(deckId)).slides.find((x) => x.id === slideId)?.line ?? '')).length;
      if (process.env.CUT_DEBUG === key) for (const t of cands.map((c) => (c.length > said ? c.map((x, i) => (i >= Math.max(1, said) ? { ...x, bare: /** @type {const} */ (true) } : x)) : c))) {
        const j = await judge(t.length, false, false, t);
        console.log(key, 'row cut', JSON.stringify(t), j.ok, j.hs.map(Math.round).join('/'), 'cards', t.map((x, i) => Math.round(partHeight(x, i, t.length))).join('/'), 'rooms', j.hs.map((hh, i) => JSON.stringify(fits(hh, { id: data.id, h: partHeight(t[i], i, t.length) }).p.maxH) + (fits(hh, { id: data.id, h: partHeight(t[i], i, t.length) }).ok ? ' ok' : ' NO')).join(' | '));
      }
      for (const t of data ? cands : []) {
        const bare = t.length > said ? t.map((x, i) => (i >= Math.max(1, said) ? { ...x, bare: /** @type {const} */ (true) } : x)) : null;
        for (const c of [t, ...(bare ? [bare] : [])]) if ((await judge(c.length, false, false, c)).ok) { cuts[key] = { n: c.length, tools: c }; return true; }
        // (the buttons on the last part only, where each part's own buttons leave it too tall)
        if (spread) {
          buttonsLast = true;
          for (const c of [t, ...(bare ? [bare] : [])]) if ((await judge(c.length, false, false, c)).ok) { cuts[key] = { n: c.length, tools: c, buttonsLast: true }; return true; }
          buttonsLast = false;
        }
      }
      return false;
    };
    // (a card that cannot be cut at a row, a scope, a stent, a trial that stands whole: the words come first, and the card stands on a last part that has no sentence of its own, with the title,
    //  the buttons and the source; the coordinator's call of 17 Dec, the cut is at the row between the words and the card)
    const cardApart = async () => {
      // (a question slide's stent card: the question, then the side view with the first answer, then the loss chart with the buttons)
      if (data && tool0?.kind === 'stent' && tool0.show?.includes('lumen') && tool0.show.includes('loss') && PLAYS.some((f) => (copied0 ?? {})[f])) {
        const t = /** @type {ToolPart[]} */ ([{ kind: 'card' }, { kind: 'stent', show: ['lumen'] }, { kind: 'stent', show: ['loss'], bare: true }]);
        spread = buttonsOnEveryPart(slide0, true);
        if ((await judge(3, true, false, t)).ok) { cuts[key] = { n: 3, cardLast: true, tools: t }; return true; }
      }
      if (!data || !['scope', 'stent', 'trial', 'menu'].includes(tool0?.kind) || PLAYS.some((f) => (copied0 ?? {})[f])) return false;
      for (let n = Math.max(2, k) + (k > 1 ? 0 : 0); n <= MAX_N; n++) {
        const t = /** @type {ToolPart[]} */ (Array.from({ length: n }, (_, i) => (i === n - 1 ? { kind: 'card', bare: true } : { kind: 'card' })));
        spread = buttonsOnEveryPart(slide0, true);
        if ((await judge(n, true, false, t)).ok) { cuts[key] = { n, cardLast: true, tools: t }; return true; }
      }
      // (a trial card that is tall even whole on its own part: the words, then its labelled lines and its result a part each, every part with the title and the buttons)
      if (tool0.kind === 'trial' && trialById(tool0.id)) {
        for (let n = Math.max(2, k) + 1; n <= MAX_N; n++) {
          const t = /** @type {ToolPart[]} */ (Array.from({ length: n }, (_, i) => (i < n - 2 ? { kind: 'card' }
            : { kind: 'trial', id: tool0.id, only: i === n - 2 ? 'who' : 'result', bare: true })));
          spread = buttonsOnEveryPart(slide0, true);
          if ((await judge(n, true, false, t)).ok) { cuts[key] = { n, cardLast: true, tools: t }; return true; }
        }
      }
      return false;
    };
    if (data && fits(0, data).p.overflow.includes(data.id)) {
      if (await rowCut()) continue;
      alone.push({ at: key, data: Math.round(data.h), room: Math.round(fits(0, data).p.maxH.data) });
      continue;
    }
    let got = null;
    for (let n = k + 1; n <= MAX_N && !got; n++) if ((await judge(n, false)).ok) got = { n };
    // (words first only where the card is the slide's alone: a procedure, a time-lapse, the catheter, a case or a question plays its card with the first words)
    const copied = (await sourceOf(deckId)).slides.find((s) => s.id === slideId);
    const plays = PLAYS.some((f) => copied?.[f]);
    // (and only where the card is the slide's own: a card held over from the slide before stands on the first part, ui/cards/keep.ts)
    const own = !!(copied?.tool || copied?.visual);
    // (a summary table's words first: the words alone, then the table over the slides it was cut into, each with its title, overlay.ts wordsFirst)
    const tableSlide = slide0.visual === 'table' && Array.isArray(slide0.of);
    if (data && own && !plays) for (let n = Math.max(2, k); n <= MAX_N && !got; n++) if ((await judge(n, true)).ok) got = { n, cardLast: true };
    if (process.env.CUT_DEBUG === key) for (let n = k; n <= MAX_N; n++) for (const l of [false, true]) {
      const j = await judge(n, l);
      console.log(key, n, l ? 'words first' : '', j.hs.map(Math.round).join('/'), 'rooms', JSON.stringify(fits(j.hs[0] ?? 0, data).p.maxH), 'data', data?.h);
    }
    const tryTableWordsFirst = async () => {
      if (!data || !tableSlide) return false;
      for (let n = k + 1; n <= MAX_N + 1; n++) if ((await judge(n, true)).ok) { cuts[key] = { n, cardLast: true }; return true; }
      return false;
    };
    // (the last cut tried: the card stays on the first part, where it plays with the first words, and the later parts are the words alone)
    const tryCardFirst = async () => {
      if (!data || !own) return false;
      for (let n = Math.max(2, k); n <= MAX_N; n++) if ((await judge(n, false, false, null, true)).ok) { cuts[key] = { n, cardFirst: true }; return true; }
      return false;
    };
    // (the last resort: the compare buttons on the last part only, where every part's buttons leave each part too tall beside the card)
    const tryButtonsLast = async () => {
      if (!data || !spread) return false;
      buttonsLast = true;
      const can = [[false, false], ...(own && !plays ? [[true, false]] : []), ...(own ? [[false, true]] : [])];
      for (const [last, cf] of can) for (let n = Math.max(2, k); n <= MAX_N; n++) {
        if ((await judge(n, last, false, null, cf)).ok) { cuts[key] = { n, ...(last ? { cardLast: true } : {}), ...(cf ? { cardFirst: true } : {}), buttonsLast: true }; return true; }
      }
      buttonsLast = false;
      return false;
    };
    // (a case's algorithm chart does not play with the case's words: where nothing else fits it gets the last slide, his pick 22 Dec;
    //  where no sentence fits beside it, the words are all said before it rather than leave one on a slide of its own)
    const tryChartApart = async () => {
      if (!data || tool0?.kind !== 'path') return false;
      for (let n = Math.max(2, k); n <= MAX_N; n++) {
        if ((await judge(n, true)).ok) { cuts[key] = { n, cardLast: true }; return true; }
        const t = /** @type {ToolPart[]} */ (Array.from({ length: n }, (_, i) => (i === n - 1 ? { kind: 'card', bare: true } : { kind: 'card' })));
        if ((await judge(n, true, false, t)).ok) { cuts[key] = { n, cardLast: true, tools: t }; return true; }
      }
      return false;
    };
    if (got) cuts[key] = got;
    else if (!(await cardApart()) && !(await rowCut()) && !(await tryCardFirst()) && !(await tryButtonsLast()) && !(await tryTableWordsFirst()) && !(await tryChartApart())) alone.push({ at: key, words: true });
  }
  return { cuts, alone };
}

const args = process.argv.slice(2), at = args.indexOf('--walks');
if (at >= 0) writeFileSync(INPUTS, `${JSON.stringify(inputsFrom(args[at + 1], args.includes('--merge') ? JSON.parse(readFileSync(INPUTS, 'utf8')) : {}))}\n`);
const inputs = JSON.parse(readFileSync(INPUTS, 'utf8'));
const table = {}, large = {}, report = [];
// (two tables from the same walks: Settings › Text size Large changes only the words' own height)
for (const [out, linek, name] of /** @type {const} */ ([[table, 1, ''], [large, WORDS_LARGE, ', Large text']])) {
  for (const cls of Object.keys(CLASSES)) {
    if (!inputs[cls] || !Object.keys(inputs[cls]).length) continue;
    const { cuts, alone } = await cutsFor(cls, inputs[cls], linek);
    // (Large: where no cut of the larger words fits, the slide keeps the Normal size and the Normal cut: `plain`)
    if (linek !== 1) for (const a of alone) cuts[a.at] = { ...table[cls][a.at] ?? { n: 1 }, plain: true };
    out[cls] = cuts;
    report.push(`${cls} (${CLASSES[cls].vp.join(' x ')}${name}): ${Object.keys(cuts).length} slides cut, ${alone.length} the cut cannot fit`);
    for (const a of alone) report.push(`  ${a.at}: ${a.words ? 'no cut of the words fits' : `data card ${a.data} px in ${a.room}`}`);
  }
}
// (a card's parts are written once, as a named list each cut of every class reads: the same trial cut on five classes is one list, not five copies)
const partLists = new Map();
const listOf = (tools) => { const k = JSON.stringify(tools); if (!partLists.has(k)) partLists.set(k, `P${partLists.size + 1}`); return partLists.get(k); };
const tool = (t) => `  ${JSON.stringify(t).replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'").replace(/,/g, ', ')},`;
const entry = ([k, c]) => `    '${k}': { n: ${c.n}${c.cardLast ? ', cardLast: true' : ''}${c.cardFirst ? ', cardFirst: true' : ''}${c.buttonsLast ? ', buttonsLast: true' : ''}${c.each ? ', each: true' : ''}${c.plain ? ', plain: true' : ''}${c.tools ? `, tools: ${listOf(c.tools)}` : ''} },`;
const bodyOf = (t) => Object.entries(t).map(([cls, cuts]) => `  '${cls}': {\n${Object.entries(cuts).map(entry).join('\n')}\n  },`).join('\n');
const body = bodyOf(table), largeBody = bodyOf(large);
const lists = [...partLists].map(([k, name]) => `const ${name}: readonly ToolPart[] = [\n${JSON.parse(k).map(tool).join('\n')}\n];`).join('\n');
const text = `// Made by scripts/gen-screen-cuts.mjs from tests/fixtures/screen-cut-inputs.json: never edit by hand (screen-cuts.ts says what it is).
import type { ScreenClass, ScreenCut, ToolPart } from './screen-cuts.ts';
${lists ? `\n${lists}\n` : ''}
export const CUTS: Readonly<Partial<Record<ScreenClass, Readonly<Record<string, ScreenCut>>>>> = {
${body}
};
export const LARGE_CUTS: typeof CUTS = {
${largeBody}
};
`;
console.log(report.join('\n'));
if (args.includes('--check')) {
  const same = existsSync(OUT) && readFileSync(OUT, 'utf8') === text;
  console.log(same ? 'screen cuts: current' : 'screen cuts: STALE (node scripts/gen-screen-cuts.mjs)');
  process.exit(same ? 0 : 1);
}
writeFileSync(OUT, text);
