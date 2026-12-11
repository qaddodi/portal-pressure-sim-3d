// Copied from the 2D app (src/ui/from-readings.js). Only the import addresses differ. Kept here since 28 Nov 2026: edit this file directly.
// "From readings" (the patient menu's top row): the readings a person has, entered step by step, and the model scenarios that could give them
// (src/engine/portal/inverse.js: a search over the engine's own lesion families, never a diagnosis). A sheet on a phone and a popover under the menu's
// button elsewhere, built by util.js popover so it is the same glass, the same sheet over the dock and the same Esc and outside tap as every menu.
//
// Five short steps (pressures; stiffness; spleen, blood and varices; fluid; Doppler, with a TIPS asked first and its stent rows), each with a "3 of 8 lesions still fit" strip under the progress
// bar so the narrowing is the feedback, and a Skip on every one: nothing is required, and a reading left blank is unknown, never a guess. Once two
// readings are in, the scenarios are listed as one compact row each (ties as ties: name, share of the likelihood, a bar, a chip per reading, one line of
// why); a tap opens the row's card (what it cannot explain, the settings that fit, what it would predict for the readings that were not entered), and
// the limits of the model stay folded under it. The next reading that would split the candidates is named at the top, or the plain statement that
// none the model makes would. "Open as patient" saves the scenario under Patients as "Yours" and loads it.
//
// While the fit runs on the model the list holds still, dimmed, with a progress line; it is rebuilt once, when the fit is done (review U5).
// Nothing here moves a frame: a step is swapped in with the shared fade (swapFade; Reduce Motion keeps the fade), a row opens by the shared
// transform fold (fold-slide.js), and every colour is a token.

import { h, svgIcon, popover, closePopover, swapFade, swapText, announce } from '../dom2d.ts';
import { slideFold } from './fold-slide.copied.js';
import { D_SMALL } from '../dom2d.ts';
import { createInverseRemote } from './inverse-remote.copied.js';
import { FAMILIES, FAMILY, AXES, LESION, LESION_IDS, settingsOf } from '../../../engine/hales/portal/inverse-families.js';
import { TRY_CASES } from '../../../engine/hales/portal/inverse-try-cases.js';
import {
  READING_KEYS, MIN_READINGS, FEW_READINGS, OUTSIDE, readingText, chipText, modelText, numberText, gapLine, rangeText, reasonsFor, bandsOf,
} from '../../../engine/hales/portal/inverse.js';
// (11 Dec 2026: the facts, the after-TIPS rows and patientFor come through one adapter until the engine sync brings them; engine-facts.ts says how to delete it)
import { FACTS, FACT_NOTE, READINGS_ALL as READINGS, PAIR_KEYS, AFTER, AFTER_KEYS, summaryOf, searchRaw, patientFor } from '../engine-facts.ts';

// (11 Dec 2026, Mohammad's pick A of the From readings mocks, "Ok just do it": a first step of what imaging and labs already settled. Every row starts Unknown, and
// Unknown leaves its key out of what the search reads. The TIPS question and the serum albumin moved here; the albumin is held as given.)
export const STEPS = Object.freeze([
  {
    id: 'facts', name: 'Known for sure', q: 'What do you already know for sure?', keys: FACTS.map((r) => r.id),
    sub: 'From imaging and labs. Leave anything you are unsure of as Unknown. Nothing here is required.',
  },
  { id: 'pressures', name: 'Pressures', q: 'Do you have pressures?', sub: 'From a hepatic vein catheter, an EUS or a right heart study. Enter any you have.', keys: ['whvp', 'fhvp', 'hvpg', 'pv', 'ppg', 'ivc', 'ra'] },
  { id: 'stiffness', name: 'Stiffness', q: 'Do you have liver or spleen stiffness?', sub: 'Either one helps.', keys: ['lsm', 'ssm'] },
  { id: 'size', name: 'Spleen and blood', q: 'Spleen, platelets and varices?', sub: 'Size on ultrasound or CT, the blood count, the endoscopy.', keys: ['spleen', 'plt', 'varix'] },
  { id: 'fluid', name: 'Fluid', q: 'Ascites?', sub: 'Ultrasound and diagnostic paracentesis.', keys: ['asc', 'aalb', 'saag', 'asctp'] },
  // (9 Dec 2026: the Doppler readings are their own step; the portal vein velocity moved here from the fluid step.
  // A TIPS is a fact, asked on the first step since 11 Dec; the stent rows are always here and stand dimmed until it is Yes, so the step never changes size.)
  {
    id: 'doppler', name: 'Doppler', q: 'Doppler velocities?', keys: ['pvVel', 'svVel', 'haPsv', 'haEdv', 'tipsMid', 'tipsProx', 'tipsDist'],
    sub: 'From ultrasound, each a mean over a few breaths. The stent rows open once the first step says there is a TIPS.',
  },
]);

// What each row says under its name: where it comes from. It never repeats the row's name (review U7), and the allowed errors are not here: the review explains them once.
const SUBS = {
  whvp: 'Balloon wedged in a hepatic vein', fhvp: 'The same vein, free', hvpg: 'Only if you do not have both pressures above', pv: 'Direct or by EUS',
  ivc: 'Pressure in the IVC', ra: 'Right heart study',
  ppg: 'EUS-PPG, if you do not have both pressures above', lsm: 'Transient elastography', ssm: 'Transient elastography',
  spleen: 'Longest length, ultrasound or CT', plt: 'From the blood count', varix: 'At endoscopy', asc: 'On ultrasound', aalb: 'From the diagnostic paracentesis', saag: 'Only if you do not have both albumins above', asctp: 'From the same paracentesis as the SAAG',
  pvVel: 'Mean velocity; 0 is no flow, negative is hepatofugal',
  svVel: 'Mean velocity in the splenic vein', haPsv: 'Peak systolic; the model sets the buffer response to fit it', haEdv: 'End diastolic, the same artery',
  tipsMid: 'Middle of the stent', tipsProx: 'Portal vein end (proximal)', tipsDist: 'Hepatic vein end (distal)',
};
/** The stent rows: dimmed until a TIPS is said to be there (the rows stay put, so the step keeps its size). */
export const NEEDS_TIPS = new Set(['tipsd', 'tipsMid', 'tipsProx', 'tipsDist']);
/** A TIPS is there: the facts step's Yes (an older raw's `tips: 1` still means yes). */
export const tipsIn = (raw) => raw.tips === 'yes' || Number(raw.tips) === 1;
/** The pressures step holds two columns, before and after the TIPS (only with a TIPS; raw.pair = 1). */
export const pairOn = (raw) => tipsIn(raw) && Number(raw.pair) === 1;
const WAITING_WORDS = 'The shipped grid holds stents of 8, 10 and 12 mm only, so starting patients at this diameter are run now. The list appears in a few seconds and then refines.';
const stentWords = (facts) => (facts.d != null ? `Stent diameter ${facts.d} mm, as entered.` : 'Stent diameter not entered: the fit chooses it, 6 to 12 mm.');
/** A reading the person does not type because it is made from two they did: the field shows it, read-only, and says where it comes from (review U8). */
// (SAAG, Mohammad 4 Dec: "instead of asking for SAAG ask for Ascitic albumin and Serum albumin and make it calculate it just like HVPG". The two albumins are
// not model readings, so they are made into the SAAG here, once, in entered(): the search, the review and "Open as patient" all read that one value.)
// (11 Dec 2026: the serum albumin is a fact, asked on the first step and held as given; the SAAG is made from it and the ascitic albumin. The after-TIPS column makes its own two.)
const DERIVED = Object.freeze({
  hvpg: { from: ['whvp', 'fhvp'], note: 'From WHVP − FHVP', made: 'made from two pressures' },
  ppg: { from: ['pv', 'ivc'], note: 'From portal vein − IVC', made: 'made from two pressures' },
  saag: { from: ['alb', 'aalb'], note: 'From serum − ascitic albumin', made: 'made from the two albumins', typed: true },
  [AFTER.hvpg]: { from: [AFTER.whvp, AFTER.fhvp], note: 'From WHVP − FHVP', made: 'made from two pressures', after: true },
  [AFTER.ppg]: { from: [AFTER.pv, AFTER.ivc], note: 'From portal vein − IVC', made: 'made from two pressures', after: true },
});
/** The row the person types that is not a model reading or a fact: the ascitic albumin the SAAG is made of (with the serum albumin, a fact). */
export const ALBUMINS = Object.freeze({
  aalb: { label: 'Ascitic albumin', short: 'Ascitic albumin', unit: 'g/dL', kind: 'abs', min: 0, max: 6 },
});
/** The facts step's rows, by key, as the entry reads a row: a choice ('fact', its options) or a number (its unit and range). Labels and options are the engine's FACTS, never typed here. */
export const FACT_ROWS = Object.freeze(Object.fromEntries(FACTS.map((r) => [r.id, {
  label: r.label, short: r.label, sub: r.sub, group: r.group, unit: r.unit ?? '', kind: r.options ? 'fact' : 'abs', options: r.options ?? null,
  min: r.min ?? 0, max: r.max ?? Infinity, needs: r.needs,
}])));
const isChoice = (k) => FACT_ROWS[k]?.kind === 'fact';
/** Every row of the entry: the model's readings (with the after-TIPS column), the ascitic albumin and the facts. */
const ROWS = Object.freeze({ ...READINGS, ...ALBUMINS, ...FACT_ROWS });
/** A step's rows now: the pressures step adds the after-TIPS column while it is on. */
export const keysOf = (st, raw) => (st.id === 'pressures' && pairOn(raw) ? [...st.keys, ...PAIR_KEYS.map((k) => AFTER[k])] : st.keys);
const tolText = (k) => { const r = READINGS[k]; return r.kind === 'grade' ? '' : r.kind === 'log' ? `±${Math.round(r.sigma * 100)}%` : `±${r.sigma}${r.unit ? ' ' + r.unit : ''}`; };
const RESULT_MIN = MIN_READINGS;

/** Words for a family's status in the chips and cards. */
const STATUS_WORD = { best: 'Fits best', tie: 'Fits about equally', possible: 'Possible', out: 'Ruled out' };
const MARK_WORD = { fit: 'fits', near: 'close', off: 'does not fit' };

/** The state of the flow, kept for the page's life so the sheet can be closed and opened again where it was left. */
const state = { step: 0, raw: {}, view: 'steps', edit: false, back: null, open: new Set(), caseId: null, guess: new Set(), guessed: false };   // view: 'steps' | 'review' | 'results' | 'cases' | 'guess' (a case to guess before the scenarios; caseId the case, guess the lesions picked, guessed that they were revealed); edit: a step opened from the review (back: 'review') or from the results (back: 'results') to change one reading; open: the scenario rows that are open   // raw: what was typed, by reading key (a string, or a grade index for asc and varix)

const parse = (k, v) => {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return v;
  // (a minus typed or pasted as the true minus sign or an en dash is still a minus)
  const n = Number(String(v).trim().replace(',', '.').replace(/^[\u2212\u2013]/, '-'));
  return Number.isFinite(n) ? n : NaN;
};
/**
 * What a typed row says about what is typed in it: whether it is wrong and the words for it. The one place a row's red border and its hint are worked out, from the typed text alone, so a row
 * built again, typed in, or switched back on (the stent rows after a TIPS Yes) shows what its text says, never what an earlier state left.
 */
export function rowCheck(k, text) {
  const r = ROWS[k], v = parse(k, text), bad = v !== null && (Number.isNaN(v) || v < r.min || v > r.max);
  return { bad, hint: bad ? (Number.isNaN(v) ? 'A number, please' : `Outside ${r.min} to ${r.max}`) : '' };
}
/**
 * The stent rows follow the TIPS answer: dimmed and read-only (and no red border, no hint) while no TIPS is there, and the typed text checked again when it is. `find(k)` gives a row's input or null.
 * Written for `body.querySelector`, kept apart so a test can drive it with plain objects.
 */
export function syncStentRows(find, raw) {
  const withTips = tipsIn(raw);
  for (const k of NEEDS_TIPS) {
    const input = find(k); if (!input) continue;
    const row = input.closest('.fr-row'), hint = row.querySelector('.fr-hint');
    input.disabled = !withTips; row.dataset.off = withTips ? '0' : '1';
    const c = withTips ? rowCheck(k, raw[k]) : { bad: false, hint: '' };
    row.dataset.bad = c.bad ? '1' : '0';
    if (hint) hint.textContent = c.hint;
  }
}
/** A typed row's number when it is a number inside its range, else null. */
const goodRaw = (raw, k) => { const v = parse(k, raw[k]), r = ROWS[k]; return v === null || Number.isNaN(v) || v < r.min || v > r.max ? null : v; };
/** SAAG = serum albumin − ascitic albumin (g/dL, to the hundredth so 1.05 stays under 1.1), or null until both are typed and in range. */
export const saagOf = (raw) => { const s = goodRaw(raw, 'alb'), a = goodRaw(raw, 'aalb'); return s === null || a === null ? null : Math.round((s - a) * 100) / 100; };
/** The keyboard a row asks for: the decimal pad, or the text keyboard where a value may be negative (iOS's decimal pad has no minus). */
export const keyboardFor = (r) => (r.min < 0 ? 'text' : 'decimal');
/** A typed-made value (the SAAG): one decimal, or two when the hundredth matters. */
export const madeText = (v) => (Math.round(v * 10) === v * 10 ? v.toFixed(1) : v.toFixed(2));
/** A choice fact's value as the search reads it, or null for Unknown (an older raw's `tips: 1` or `0` is Yes or No). */
const choiceOf = (k, v) => {
  if (FACT_ROWS[k].options.some(([o]) => o === v)) return v;
  if (k === 'tips' && v != null && v !== '' && (Number(v) === 1 || Number(v) === 0)) return Number(v) === 1 ? 'yes' : 'no';
  return null;
};
/**
 * What the search reads: the typed readings, the facts (a choice left Unknown is no key at all), the paired column's switch, and the SAAG made from the two albumins when both are in
 * (a typed SAAG then is not used, as the HVPG is not with both pressures). Handed through the adapter, which says a TIPS the old way until the engine sync.
 */
export function readingsOf(raw) {
  const out = {};
  for (const k of Object.keys(raw)) {
    if (k in ALBUMINS) continue;
    if (k === 'pair') { if (Number(raw.pair) === 1) out.pair = 1; continue; }
    const v = isChoice(k) ? choiceOf(k, raw[k]) : parse(k, raw[k]);
    if (v !== null) out[k] = v;
  }
  const saag = saagOf(raw);
  if (saag !== null) out.saag = saag;
  return searchRaw(out);
}
// (the stent readings count only while a TIPS is said to be there: set back to No or Unknown, their rows go dim and what was typed in them is no reading, audit 10 Dec)
// (11 Dec: the paired column and its switch count only while a TIPS is there and the switch says before and after)
export const liveRaw = (raw) => {
  const tips = tipsIn(raw), pair = pairOn(raw);
  return Object.fromEntries(Object.entries(raw).filter(([k]) => (tips || (!NEEDS_TIPS.has(k) && k !== 'pair')) && (pair || !AFTER_KEYS.has(k))));
};
const entered = () => readingsOf(liveRaw(state.raw));

/**
 * ctx: { makeWorker(): the refinement worker, openYours(f, p, readings, steps): saves the scenario (and the steps after it, patientFor) as Yours and loads it }.
 * Returns { open(anchor), close() }.
 */
export function createFromReadings(ctx) {
  const remote = createInverseRemote(ctx.makeWorker);
  let body = null, el = null, offRemote = null, askT = 0, lastSig = '';

  const chipState = (res, f) => (!res.ready && (f.status === 'best' || f.status === 'tie') ? 'possible' : f.status);

  // ── The strip under the progress bar: "3 of 8 lesions still fit" and every lesion as a pill, filled where it fits, outlined where it is possible,
  // struck through where the readings rule it out. Made once for a step and updated in place at each key (the state is an attribute the stylesheet
  // fades; the count crossfades), so nothing pops. ──
  let still = null;
  function makeStill() {
    const num = h('b', {}, String(LESION_IDS.length)), fine = h('p', { class: 'fr-fine' });
    const pillEls = new Map(LESION_IDS.map((id) => [id, h('span', { class: 'fr-pill', 'data-s': 'possible', role: 'listitem' }, LESION[id].short)]));
    const root = h('div', { class: 'fr-still' },
      h('div', { class: 'fr-count' }, num, h('span', {}, `of ${LESION_IDS.length} lesions still fit`)),
      h('div', { class: 'fr-pills', role: 'list', 'aria-label': 'Lesions still in play' }, [...pillEls.values()]), fine);
    let first = true;
    const update = (res) => {
      // (a lesion is as possible as the best mix that holds it)
      const order = ['best', 'tie', 'possible', 'out'], by = {};
      for (const f of res.families) for (const id of FAMILY[f.id].axes) { const st = chipState(res, f); if (!by[id] || order.indexOf(st) < order.indexOf(by[id])) by[id] = st; }
      let fit = 0;
      for (const id of LESION_IDS) { const st = by[id] || 'possible', pe = pillEls.get(id); if (st !== 'out') fit++; pe.dataset.s = st; pe.setAttribute('aria-label', `${LESION[id].short}: ${STATUS_WORD[st].toLowerCase()}`); }
      const t = String(fit);
      if (num.textContent !== t) { if (first) num.textContent = t; else swapText(num, t); }
      first = false;
      // (the names are words since the humanized pass, humanized.css .fr-pill: a leading one bold, a ruled-out one struck through; the key says what is drawn, audit 10 Dec)
      fine.textContent = res.ready ? 'Bold: fits best or about equally. Plain: possible. Struck through: ruled out.' : `Bold once ${RESULT_MIN} readings are in. Struck through: ruled out.`;
    };
    return { el: root, update };
  }

  // One fold for every row that opens: the shared transform slide (fold-slide.js), never a height eased.
  const fold = (item, box, open) => slideFold({ item, inner: box.firstElementChild, root: body, open, set: (v) => box.classList.toggle('on', v), ms: D_SMALL });
  /** A closed line that opens its content under it (the limits of the model, how readings are compared). */
  function disclosure(label, make) {
    const box = h('div', { class: 'fr-cb' }, h('div', {}, make()));
    const btn = h('button', { type: 'button', class: 'fr-dh', 'aria-expanded': 'false' }, h('span', {}, label), svgIcon('chev-right', 'fr-chev'));
    const item = h('div', { class: 'fr-disc' }, btn, box);
    btn.addEventListener('click', () => { const on = !box.classList.contains('on'); btn.setAttribute('aria-expanded', String(on)); fold(item, box, on); });
    return item;
  }

  // ── A row of the entry ──
  function numRow(k) {
    const r = ROWS[k];
    const off = NEEDS_TIPS.has(k) && !tipsIn(state.raw);
    // (a row whose range goes below zero, the portal vein's hepatofugal velocity, needs a minus key, which iOS's decimal pad does not have (audit 10 Dec): its keyboard is the text one)
    const input = h('input', { type: 'text', inputmode: keyboardFor(r), autocomplete: 'off', spellcheck: 'false', placeholder: '–', 'aria-label': `${r.label}${r.unit ? ' in ' + r.unit : ''}`, value: state.raw[k] ?? '', 'data-k': k });
    input.disabled = off;
    // (a row built again for a step comes back as its text says: a wrong number still red, a dimmed stent row never; a made row, HVPG and SAAG, is checked by liveParts)
    const c = off || DERIVED[k] ? { bad: false, hint: '' } : rowCheck(k, state.raw[k]);
    const hint = h('span', { class: 'fr-hint', 'aria-live': 'polite' }, c.hint);
    const row = h('label', { class: 'fr-row', 'data-known': state.raw[k] ? '1' : '0', 'data-off': off ? '1' : '0', 'data-bad': c.bad ? '1' : '0' },
      h('span', { class: 'fr-l' }, h('b', {}, r.label), subOf(k) ? h('i', {}, subOf(k)) : null),
      h('span', { class: 'fr-in' }, input, r.unit ? h('em', {}, r.unit) : null), hint);
    wireInput(input, k, row, hint);
    return row;
  }
  const subOf = (k) => ROWS[k].sub ?? SUBS[k];
  /** Typing in a field: the raw, the box's known and red, its hint, and the live parts. `box` is a row or a paired cell. */
  function wireInput(input, k, box, hint) {
    input.addEventListener('input', () => {
      state.raw[k] = input.value;
      if (!input.value.trim()) delete state.raw[k];
      const c = rowCheck(k, input.value);
      box.dataset.known = input.value.trim() ? '1' : '0'; box.dataset.bad = c.bad ? '1' : '0';
      if (hint) hint.textContent = c.hint;
      changed();
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(1); } });
  }
  /**
   * A fact that is a choice (11 Dec 2026, his pick A): its name left and one raised control of three parts right, Unknown first and chosen until another is. Unknown takes the key
   * out of the raw, so the search never reads a guess. The parts are the button system's Seg (surface/button.css .ui-seg); the words are the engine's FACTS.
   */
  function factRow(k) {
    const r = ROWS[k], cur = choiceOf(k, state.raw[k]);
    const opts = [['', 'Unknown'], ...r.options];
    const seg = h('div', { class: 'ui-seg fr-fseg', role: 'group', 'aria-label': r.label, 'data-k': k },
      opts.map(([v, label]) => h('button', { type: 'button', 'aria-pressed': String((cur ?? '') === v), 'data-v': v }, label)));
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || !seg.contains(b)) return;
      if (b.dataset.v === '') delete state.raw[k]; else state.raw[k] = b.dataset.v;
      // (Not a TIPS any more: the pressures step goes back to one set, and the after column stops counting.)
      if (k === 'tips' && !tipsIn(state.raw)) delete state.raw.pair;
      for (const x of seg.children) x.setAttribute('aria-pressed', String(x === b));
      changed();
    });
    return h('div', { class: 'fr-row fr-fact' }, h('span', { class: 'fr-l' }, h('b', {}, r.label), r.sub ? h('i', {}, r.sub) : null), seg);
  }
  /** The facts step's rows, each group under its name, then what they hold and what they count against. */
  function factRows(keys) {
    const out = [];
    let group = null;
    for (const k of keys) {
      if (ROWS[k].group !== group) { group = ROWS[k].group; out.push(h('p', { class: 'fr-grp' }, group)); }
      out.push(isChoice(k) ? factRow(k) : numRow(k));
    }
    return out;
  }
  /** "Held as given: ... / Counts against: ..." and the one-line note, updated in place as a fact changes (liveParts). */
  const factsLines = () => {
    const { held, against } = summaryOf(liveRaw(state.raw)), list = (xs) => (xs.length ? `${xs.join(', ')}.` : 'nothing yet.');
    return { held: list(held), against: list(against) };
  };
  function factsBox() {
    const t = factsLines();
    return h('div', { class: 'fr-sum', 'aria-live': 'polite' },
      h('p', {}, h('b', {}, 'Held as given: '), h('span', { 'data-sum': 'held' }, t.held)),
      h('p', {}, h('b', {}, 'Counts against: '), h('span', { 'data-sum': 'against' }, t.against)),
      h('p', { class: 'fr-fine' }, FACT_NOTE));
  }

  // ── Before and after the TIPS (11 Dec 2026, his pick A, the paired grid): one session, two columns; HVPG and PPG made in each column ──
  const PAIR_NOTE = 'Gray numbers are made from two others: WHVP − FHVP, portal vein − IVC.';
  /** The pressures step's switch, shown only with a TIPS: one set of pressures, or before and after the TIPS. */
  function pairSwitch() {
    const on = pairOn(state.raw);
    const seg = h('div', { class: 'ui-seg fr-fseg fr-mode', role: 'group', 'aria-label': 'Pressures' },
      [['0', 'One set of pressures'], ['1', 'Before and after the TIPS']].map(([v, label]) => h('button', { type: 'button', 'aria-pressed': String((on ? '1' : '0') === v), 'data-v': v }, label)));
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || !seg.contains(b) || b.getAttribute('aria-pressed') === 'true') return;
      if (b.dataset.v === '1') state.raw.pair = 1; else delete state.raw.pair;
      changed(); show();
    });
    return seg;
  }
  /** One cell of the grid: a field for key k in the before or after column. */
  function pairCell(k) {
    const r = ROWS[k], c = DERIVED[k] ? { bad: false } : rowCheck(k, state.raw[k]);
    const input = h('input', {
      type: 'text', inputmode: keyboardFor(r), autocomplete: 'off', spellcheck: 'false', placeholder: '–',
      'aria-label': `${r.label}${r.unit ? ' in ' + r.unit : ''}`, value: state.raw[k] ?? '', 'data-k': k,
    });
    const cell = h('span', { class: 'fr-in fr-cell', 'data-known': state.raw[k] ? '1' : '0', 'data-bad': c.bad ? '1' : '0' }, input);
    wireInput(input, k, cell, null);
    return cell;
  }
  function pairGrid() {
    const rows = PAIR_KEYS.map((k) => h('div', { class: 'fr-prow' },
      h('span', { class: 'fr-l' }, h('b', {}, READINGS[k].short), subOf(k) ? h('i', {}, DERIVED[k] ? DERIVED[k].note : subOf(k)) : null),
      pairCell(k), pairCell(AFTER[k])));
    return h('div', { class: 'fr-pair' },
      h('div', { class: 'fr-prow fr-phead', 'aria-hidden': 'true' }, h('span', {}, 'mmHg'), h('span', {}, 'Before TIPS'), h('span', {}, 'After TIPS')),
      rows, h('p', { class: 'fr-fine fr-pnote', 'aria-live': 'polite' }, PAIR_NOTE));
  }
  /** The grid's one line under it: the note, or what is wrong in the first red cell. */
  const pairNote = () => {
    for (const k of PAIR_KEYS.flatMap((x) => [x, AFTER[x]])) {
      const input = body?.querySelector(`input[data-k="${k}"]`);
      if (!input || input.readOnly) continue;
      const c = rowCheck(k, state.raw[k]);
      if (c.bad) return `${ROWS[k].label}: ${c.hint.toLowerCase()}.`;
    }
    return PAIR_NOTE;
  };
  function gradeRow(k) {
    const r = ROWS[k], cur = state.raw[k] == null ? null : Number(state.raw[k]);
    const opts = [['Unknown', null], ...r.grades.map((g, i) => [g, i])];
    const seg = h('div', { class: 'seg full fr-seg', role: 'group', 'aria-label': r.label, 'data-k': k },
      opts.map(([label, v]) => h('button', { type: 'button', 'aria-pressed': String(v === cur), 'data-v': v == null ? '' : String(v) }, label)));
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || !seg.contains(b)) return;
      if (b.dataset.v === '') delete state.raw[k]; else state.raw[k] = Number(b.dataset.v);
      for (const x of seg.children) x.setAttribute('aria-pressed', String(x === b));
      changed();
    });
    return h('div', { class: 'fr-row fr-grade' }, h('span', { class: 'fr-l' }, h('b', {}, r.label), SUBS[k] ? h('i', {}, SUBS[k]) : null), seg);
  }

  // ── The steps ──
  function stepView() {
    const st = STEPS[state.step], res = remote.peek(entered()), n = res.n, last = state.step === STEPS.length - 1;
    still = makeStill(); still.update(res);
    const here = hereIn(st);
    const dots = h('div', { class: 'fr-prog', role: 'img', 'aria-label': `Step ${state.step + 1} of ${STEPS.length + 1}` }, [...STEPS, null].map((_, i) => h('i', { class: i <= state.step ? 'on' : '' })));
    const nextBtn = h('button', { type: 'button', class: 'ui-b ui-b-primary fr-next', onclick: () => go(1) }, nextLabel(here, last));
    // (the pressures step: with a TIPS, a switch for one set or before and after; before and after is the paired grid)
    const tipsHere = st.id === 'pressures' && tipsIn(state.raw), pair = st.id === 'pressures' && pairOn(state.raw);
    const rows = st.id === 'facts' ? factRows(st.keys) : pair ? null : st.keys.map((k) => (ROWS[k].kind === 'grade' ? gradeRow(k) : numRow(k)));
    const kids = [
      dots, still.el, h('p', { class: 'fr-q' }, st.q), h('p', { class: 'fr-small' }, pair ? PAIR_SUB : st.sub),
      // (Nothing entered yet, first step: a way in for a learner who has no patient to type: a textbook case, or one to guess. Review T1, T2.)
      state.step === 0 && !state.edit && !Object.keys(state.raw).length ? h('button', { type: 'button', class: 'fr-try', onclick: () => { state.view = 'cases'; show(); } }, h('span', {}, h('b', {}, 'No patient to enter?'), h('i', {}, 'Try a textbook case, or guess one')), svgIcon('chev-right', 'fr-chev')) : null,
      tipsHere ? pairSwitch() : null,
      pair ? pairGrid() : h('div', { class: 'fr-rows' }, rows),
      st.id === 'facts' ? factsBox() : null,
      h('p', { class: 'fr-fine' }, h('b', {}, 'Model scenarios, not diagnoses.')),
      // (the foot stays on screen while the rows scroll, so Next is never below the fold or under the keyboard: review U6)
      h('div', { class: 'fr-foot' }, h('p', { class: 'fr-need' }, needText(n)),
        h('div', { class: 'fr-btns' }, state.step > 0 && !state.edit ? h('button', { type: 'button', class: 'ui-b ui-b-secondary', onclick: () => go(-1) }, 'Back') : null, nextBtn)),
    ];
    return h('div', { class: 'fr-step', 'data-step': st.id }, kids);
  }
  const PAIR_SUB = 'From a hepatic vein catheter, an EUS or a right heart study. Before readings find the disease. After readings check the stent.';
  /** Whether anything is entered on this step (its rows now, the paired column too while it is on). */
  const hereIn = (st) => keysOf(st, state.raw).some((k) => state.raw[k] != null && state.raw[k] !== '');
  // The one button's words: while a reading is being changed from the review (or the scenarios) it goes back there; otherwise the next step, or the review after the last.
  // (The facts step is never skipped: Unknown is an answer, so it always says where it goes next.)
  const nextLabel = (here, last) => (state.edit ? (state.back === 'results' ? 'Back to the scenarios' : 'Back to your readings')
    : last ? 'Review your readings' : here || STEPS[state.step].id === 'facts' ? `Next: ${STEPS[state.step + 1].name.toLowerCase()}` : 'I do not have these: skip');
  const needText = (n) => (n >= RESULT_MIN ? `${n} readings entered. Enough to search.` : `${n} of the ${RESULT_MIN} readings the search needs.`);
  /** A reading made from two others, or null: HVPG and PPG from the readings the search kept, SAAG from the two albumins as typed. */
  const madeOf = (k, res) => {
    const d = DERIVED[k]; if (!d) return null;
    if (d.typed) return saagOf(state.raw);
    // (the after column is made from what was typed in it: the search reads the two pressures, as it does before)
    if (d.after) { const [a, b] = d.from.map((x) => goodRaw(liveRaw(state.raw), x)); return a === null || b === null ? null : a - b; }
    const [a, b] = d.from; return a in res.readings && b in res.readings ? res.readings[a] - res.readings[b] : null;
  };
  /**
   * The step's live parts, updated in place at each key: the strip, a reading made from two others (its field shows it, read-only, and says from
   * where: HVPG from WHVP − FHVP, PPG from portal vein − IVC) and the count of readings. No swap, so typing is never interrupted.
   */
  function liveParts() {
    if (!body || state.view !== 'steps') return;
    const res = remote.peek(entered());
    still?.update(res);
    const need = body.querySelector('.fr-need'); if (need) need.textContent = needText(res.n);
    // (The stent rows stand dimmed and read-only until a TIPS is said to be there: the rows stay, the step keeps its size.)
    syncStentRows((k) => body.querySelector(`input[data-k="${k}"]`), state.raw);
    const nb = body.querySelector('.fr-next');
    if (nb) nb.textContent = nextLabel(hereIn(STEPS[state.step]), state.step === STEPS.length - 1);
    // (the facts box says what the facts hold and count against, crossfading as a fact changes)
    const sum = body.querySelector('.fr-sum');
    if (sum) { const t = factsLines(); for (const el of sum.querySelectorAll('[data-sum]')) swapText(el, t[el.dataset.sum]); }
    for (const [k, d] of Object.entries(DERIVED)) {
      const input = body.querySelector(`input[data-k="${k}"]`); if (!input) continue;
      const v = madeOf(k, res), on = v !== null, row = input.closest('.fr-cell, .fr-row'), sub = row.querySelector('.fr-l i');
      if (on) { input.readOnly = true; input.tabIndex = -1; input.value = d.typed ? madeText(v) : v.toFixed(1); }
      else if (input.readOnly) { input.readOnly = false; input.removeAttribute('tabindex'); input.value = state.raw[k] ?? ''; }
      const was = row.dataset.derived === '1';
      row.dataset.derived = on ? '1' : '0';
      // (a made SAAG below zero: the albumins are the wrong way round; the search leaves it out and the field says why)
      if (d.typed && (on || was)) {
        const { min, max } = READINGS[k], off = on && (v < min || v > max), hint = row.querySelector('.fr-hint');
        row.dataset.bad = off ? '1' : '0';
        if (hint) hint.textContent = !off ? '' : v < min ? 'Ascitic albumin is above serum: check which is which' : `Outside ${min} to ${max}`;
      }
      const t = on ? d.note : SUBS[k];
      if (sub && sub.textContent !== t) { if (sub.dataset.set) swapText(sub, t); else sub.textContent = t; sub.dataset.set = '1'; }
    }
    const pn = body.querySelector('.fr-pnote'); if (pn) swapText(pn, pairNote());
  }
  function changed() {
    liveParts();
    clearTimeout(askT);
    askT = setTimeout(() => { remote.set(entered()); }, 450);   // (the refinement waits for the typing to rest; the ranking above is already live)
  }

  // ── The scenarios ──
  function nextText(res) {
    const nx = res.next;
    if (!nx) return null;
    const lab = (id) => FAMILY[id].short, r = READINGS[nx.key];
    const val = (id) => { const v = nx.by.find((x) => x.id === id)?.value; return v == null ? null : modelText(nx.key, v); };
    if (nx.verdict === 'none') return { lead: 'No reading this model makes would split them.', rest: res.play.map((f) => `${lab(f.id)}: ${OUTSIDE[f.id]}`) };
    const [a, b] = nx.pair, va = val(a), vb = val(b), pair = va && vb ? ` ${lab(a)} predicts about ${va}, ${lab(b)} about ${vb}.` : '';
    return { lead: nx.verdict === 'splits' ? `Next reading to take: ${r.label.toLowerCase()}. It would split ${lab(a)} from ${lab(b)}.${pair}` : `Next reading: ${r.label.toLowerCase()} helps only a little.${pair}`, rest: [] };
  }
  const refineText = () => {
    const s = remote.status(), p = remote.progress();
    if (s === 'refining') return `Fitting on the model, round ${Math.max(1, p.round + 1)} of ${p.rounds}. The list updates when it is done.`;
    if (s === 'done') return 'The fit on the model is finished, so this list is final.';
    if (s === 'library') return 'Searched the grid of settings only; the finer fit is not available here.';
    return '';
  };
  const fitChips = (f, res) => h('span', { class: 'fr-marks', role: 'list', 'aria-label': 'How each reading you entered fits' },
    Object.keys(res.readings).map((k) => h('span', { class: 'fr-mark', 'data-m': f.marks[k], role: 'listitem', 'aria-label': `${READINGS[k].short} ${MARK_WORD[f.marks[k]]}` }, READINGS[k].short)));
  const fitWith = (f) => FAMILY[f.id].axes.map((k) => `${AXES[k].label.toLowerCase()} ${rangeText(k, f.ranges[k])}`);
  // The exact settings the best fit gives the model (the ones the fit chose, then the ones that follow from them), and what the model gives back beside what was entered.
  const settingList = (rows) => h('ul', { class: 'fr-set' }, rows.map((x) => h('li', {}, h('span', {}, x.label), h('b', {}, x.text))));
  const settingBlocks = (f) => {
    const all = settingsOf(f.id, f.best.p), chosen = all.filter((x) => !x.follows), follows = all.filter((x) => x.follows);
    return h('div', {}, h('p', { class: 'fr-sub' }, 'Model settings that give this'), settingList(chosen),
      follows.length ? [h('p', { class: 'fr-sub fr-sub2' }, 'Follow from those'), settingList(follows)] : null);
  };
  // (Each unit once, in the row's name: a number column never wraps, review U11.)
  const backRows = (f, res) => Object.keys(res.readings).map((k) => {
    const r = READINGS[k], v = f.best.pred[k];
    // (A soft reading the model misses by more than two allowed errors is marked as one the model cannot reach, so the gap reads as the model's limit and not as a misfit it should fix.)
    const soft = r.soft && Math.abs(f.best.per[k]) > 2;
    return h('li', { 'data-m': f.marks[k], 'data-soft': soft ? '1' : '0' },
      h('span', {}, r.unit ? `${r.short} (${r.unit})` : r.short), h('em', {}, numberText(k, res.readings[k])), h('b', {}, v == null ? 'none' : numberText(k, v, true)));
  });
  const ratingShort = (f) => (f.rating >= 0.995 ? '99%+' : f.rating < 0.01 ? '<1%' : `${Math.round(f.rating * 100)}%`);
  const PREDICT_KEYS = ['pv', 'ppg', 'ra', 'ivc', 'ssm', 'pvVel', 'saag', 'lsm', 'spleen', 'plt'];
  const predictLine = (f, res) => PREDICT_KEYS.filter((k) => !(k in res.readings) && f.predicts[k]).slice(0, 4).map((k) => {
    const [lo, hi] = f.predicts[k], r = READINGS[k], t = (v) => readingText(k, v).replace(` ${r.unit}`, '');
    return `${r.short} ${Math.abs(hi - lo) < (r.kind === 'log' ? lo * 0.03 : 0.15) ? t(lo) : `${t(lo)} to ${t(hi)}`}${r.unit ? ' ' + r.unit : ''}`;
  });
  /** One scenario: a compact row (name, share, bar, one chip per reading, one line of why) that opens its card on a tap. */
  function card(f, res, topRating) {
    const fam = FAMILY[f.id], why = reasonsFor(fam, res.readings, f.best), n = fam.axes.length, open = state.open.has(f.id), ok = res.fit.ok;   // (no rating or bar when no scenario gives the readings: a share between scenarios says nothing then, review E1)
    const lead = why[0] || (f.gaps.length ? `Does not fit: ${f.gaps.map((g) => READINGS[g.key].short).join(', ')}.` : 'Every reading you entered is within the usual error.');
    const bar = h('i', {}); bar.style.setProperty('--fit', String(Math.max(0.02, Math.min(1, f.rating / Math.max(topRating, 1e-6)))));
    const head = h('button', { type: 'button', class: 'fr-ch', 'aria-expanded': String(open), 'aria-label': `${fam.label}. ${ok ? `${STATUS_WORD[f.status]}, relative fit ${ratingShort(f)}` : 'Does not fit all the readings'}. ${open ? 'Close' : 'Open'} the details` },
      h('span', { class: 'fr-ct' }, h('b', {}, fam.label), ok ? h('span', { class: 'fr-rate' }, ratingShort(f)) : null),
      h('span', { class: 'fr-st' }, (ok ? STATUS_WORD[f.status] : 'Closest fit') + (n > 1 ? ` · ${n === 2 ? 'two' : 'three'} lesions` : '')),
      ok ? h('span', { class: 'fr-bar', 'aria-hidden': 'true' }, bar) : null,
      fitChips(f, res), h('span', { class: 'fr-why1' }, lead), svgIcon('chev-right', 'fr-chev'));
    const bands = bandsOf(f.best.pred, fam);
    const anySoft = Object.keys(res.readings).some((k) => READINGS[k].soft && Math.abs(f.best.per[k]) > 2);
    const softNote = anySoft ? h('p', { class: 'fr-fine' }, 'Grey: the model cannot reach this reading, so it counts for less in the fit.') : null;
    const detail = h('div', { class: 'fr-cd' },
      why.length > 1 ? h('ul', { class: 'fr-why' }, why.slice(1).map((t) => h('li', {}, t))) : null,
      h('div', { class: 'fr-fit' }, n ? settingBlocks(f) : h('div', {}, h('p', { class: 'fr-sub' }, 'Model settings that give this'), h('p', { class: 'fr-fine' }, 'None changed: every setting is the healthy one.')),
        h('div', {}, h('p', { class: 'fr-sub' }, 'The model gives back'), h('ul', { class: 'fr-back' }, h('li', { class: 'fr-bh' }, h('span', {}, ''), h('em', {}, 'You'), h('b', {}, 'Model')), backRows(f, res)), softNote)),
      h('dl', { class: 'fr-kv' },
        bands.length ? [h('dt', {}, 'In the model'), h('dd', {}, bands.map((b) => h('span', { class: 'fr-band' }, `${b.label} ${b.text}: ${b.band}.`)))] : null,
        n ? [h('dt', {}, 'Settings could be'), h('dd', {}, fitWith(f).join('; '))] : null,
        // (Review T3: the readings that decide between this scenario and the next one down: what you entered, what each gives.)
        f.why?.length ? [h('dt', {}, 'Beats the next one'), h('dd', {}, f.why.map((w) => h('span', { class: 'fr-band' }, `${READINGS[w.key].short}: you entered ${readingText(w.key, w.entered)}; this gives ${w.mine == null ? 'none' : modelText(w.key, w.mine)}, the next ${w.theirs == null ? 'none' : modelText(w.key, w.theirs)}.`)))] : null,
        h('dt', {}, 'Cannot explain'), h('dd', {}, f.gaps.length ? f.gaps.map((g) => gapLine(g)).join(' ') : 'Nothing: every reading you entered is within the usual error.'),
        predictLine(f, res).length ? [h('dt', {}, 'Would predict'), h('dd', {}, predictLine(f, res).join(', ') + '. You did not enter these.')] : null),
      disclosure('Limits of the model', () => h('div', { class: 'fr-lim' }, [fam.limits, OUTSIDE[f.id], fam.ev].filter(Boolean).map((t) => h('p', {}, t)))),
      // (secondary on every card: several cards can be open at once, and a surface has one primary or none; 3 Dec review 06 B-20)
      h('div', { class: 'fr-acts' }, h('button', { type: 'button', class: 'ui-b ui-b-secondary', onclick: () => openYours(f) }, 'Open as patient')));
    const box = h('div', { class: 'fr-cb' + (open ? ' on' : '') }, detail);
    const art = h('article', { class: 'fr-card', 'data-s': f.status, 'data-f': f.id, 'data-tie': f.tieGroup || null }, head, box);
    head.addEventListener('click', () => {
      const on = !box.classList.contains('on');
      if (on) state.open.add(f.id); else state.open.delete(f.id);
      head.setAttribute('aria-expanded', String(on)); fold(art, box, on);
    });
    return art;
  }
  // ── Your readings: only what was entered, each a button that opens its step; what was not entered is one line of buttons that add it ──
  const typed = (k) => String(state.raw[k] ?? '').trim().replace(',', '.');
  function editReading(k, back) { state.caseId = null; state.step = STEPS.findIndex((st) => keysOf(st, state.raw).includes(k)); state.view = 'steps'; state.edit = true; state.back = back; show(k); }
  function reviewRow(k, res, why) {
    const made = madeOf(k, res), r = ROWS[k], known = state.raw[k] != null && state.raw[k] !== '' && !(made !== null && DERIVED[k].typed), v = parse(k, state.raw[k]);
    const derived = !known && made !== null;
    const bad = known && r.kind !== 'fact' && (Number.isNaN(v) || (r.kind !== 'grade' && (v < r.min || v > r.max)));
    let val, note = '';
    // (a fact that is a choice: the word chosen, "Open", "Hepatopetal"; it is always used as given)
    if (known && r.kind === 'fact') { const c = choiceOf(k, state.raw[k]); val = h('b', {}, r.options.find(([o]) => o === c)?.[1] ?? typed(k)); }
    else if (known && r.kind === 'grade') val = h('b', {}, r.grades[v] ?? typed(k));
    else if (known) val = h('span', { class: 'fr-val' }, h('b', {}, typed(k)), r.unit ? h('em', {}, r.unit) : null);
    else val = h('span', { class: 'fr-val' }, h('b', {}, DERIVED[k].typed ? madeText(made) : made.toFixed(1)), h('em', {}, r.unit));
    if (bad) note = `Not used: ${Number.isNaN(v) ? 'not a number' : `outside ${r.min} to ${r.max}`}`;
    else if (known && why[k]) note = `Not used: ${why[k]}`;
    else if (derived && why[k]) note = `Not used: ${why[k]}`;
    else if (derived) note = `${DERIVED[k].note}, not typed`;
    const row = h('button', { type: 'button', class: 'fr-rv', 'data-k': k, 'data-s': known ? (bad || why[k] ? 'off' : 'on') : 'derived', 'aria-label': `${r.label}: ${known ? typed(k) : DERIVED[k].made}. Change` },
      h('span', { class: 'fr-rl' }, h('b', {}, r.label), note ? h('i', {}, note) : null), val, svgIcon('chev-right', 'fr-chev'));
    row.addEventListener('click', () => editReading(k, 'review'));
    return h('li', {}, row);
  }
  const isKnown = (k) => state.raw[k] != null && state.raw[k] !== '';
  const compareView = () => h('div', { class: 'fr-cmp' },
    h('p', { class: 'fr-fine' }, 'A value the model gives fits when it is within one allowed error of yours, is close within two, and does not fit beyond that. The allowed errors:'),
    h('ul', { class: 'fr-tol' }, READING_KEYS.filter((k) => READINGS[k].kind !== 'grade').map((k) => h('li', {}, h('span', {}, READINGS[k].short), h('b', {}, tolText(k))))),
    h('p', { class: 'fr-fine' }, 'Ascites and varices are grades: a model value inside the grade you chose fits, and outside it is counted from the nearer edge.'));
  // (11 Dec 2026, his pick: what was entered, grouped by step, "Known for sure" first; a tap on a row opens its step. A stent row with no TIPS and the after column
  // when it is off are not shown: they do not count.)
  function reviewView() {
    const res = remote.peek(entered()), why = Object.fromEntries(res.dropped.map((d) => [d.key, d.why]));
    const live = liveRaw(state.raw), have = Object.keys(live).filter((k) => k !== 'pair').length;
    const shown = (k) => (k in live && isKnown(k)) || madeOf(k, res) !== null;
    const groups = STEPS.filter((st) => keysOf(st, state.raw).some(shown)).map((st) => h('section', { class: 'fr-rg', 'aria-label': st.name, 'data-step': st.id },
      h('div', { class: 'fr-rgh' }, h('b', {}, st.name)),
      h('ul', {}, keysOf(st, state.raw).filter(shown).map((k) => reviewRow(k, res, why)))));
    // (the facts left Unknown are answers, not gaps: only a fact's number is offered to add)
    const missing = STEPS.flatMap((st) => keysOf(st, state.raw)).filter((k) => !shown(k) && !isChoice(k) && !(NEEDS_TIPS.has(k) && !tipsIn(state.raw)));
    const ok = res.n >= RESULT_MIN, go2 = h('button', { type: 'button', class: 'ui-b ui-b-primary fr-next', onclick: () => go(1) }, 'Show scenarios');
    go2.disabled = !ok;
    return h('div', { class: 'fr-review' },
      h('div', { class: 'fr-prog', role: 'img', 'aria-label': `Step ${STEPS.length + 1} of ${STEPS.length + 1}` }, [...STEPS, null].map(() => h('i', { class: 'on' }))),
      h('p', { class: 'fr-q' }, 'Your readings'),
      h('p', { class: 'fr-small' }, have ? 'Choose one to change it. What is not entered stays unknown, and the search never fills it in.' : 'Nothing entered yet. Choose a reading below to add it.'),
      groups,
      notes(res),
      missing.length ? h('div', { class: 'fr-miss' }, h('p', { class: 'fr-sub' }, 'Not entered: tap to add'), h('div', { class: 'fr-chips' }, missing.map((k) => h('button', { type: 'button', class: 'fr-rc', 'data-k': k, onclick: () => editReading(k, 'review') }, ROWS[k].short)))) : null,
      disclosure('How readings are compared', compareView),
      h('p', { class: 'fr-fine' }, h('b', {}, 'Model scenarios, not diagnoses.')),
      h('div', { class: 'fr-foot' }, h('p', { class: 'fr-need' }, needText(res.n)),
        h('div', { class: 'fr-btns' }, h('button', { type: 'button', class: 'ui-b ui-b-secondary', onclick: () => { state.step = STEPS.length - 1; state.view = 'steps'; state.edit = false; show(); } }, 'Back'), go2)));
  }
  /** "Ruled out: any mix with a heart lesion, an IVC web or a portal clot": said by lesion, not as a list of every mix (review U4). */
  function ruledOutText(res) {
    const out = res.families.filter((f) => f.status === 'out');
    if (!out.length) return null;
    const outIds = new Set(out.map((f) => f.id)), gone = new Set(LESION_IDS.filter((id) => FAMILIES.filter((f) => f.axes.includes(id)).every((f) => outIds.has(f.id))));
    const words = [], heart = gone.has('rhf') && gone.has('constr');
    if (heart) words.push('a heart lesion');
    for (const id of LESION_IDS) if (gone.has(id) && !(heart && (id === 'rhf' || id === 'constr'))) { const sh = LESION[id].short; words.push(/^[A-Z][a-z]/.test(sh) ? sh[0].toLowerCase() + sh.slice(1) : sh); }
    // (ruled out for what the mix does together, not for a lesion that is out on its own; a mix that only adds a trace to a smaller one is not ruled out, it is not needed)
    const rest = out.filter((f) => f.id !== 'none' && !f.redundant && !FAMILY[f.id].axes.some((id) => gone.has(id)));
    const list = words.length > 1 ? `${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}` : words[0];
    const parts = [];
    if (outIds.has('none')) parts.push('a normal liver');
    if (words.length) parts.push(`any mix with ${list}`);
    if (rest.length) parts.push(`${rest.length} other ${rest.length === 1 ? 'mix' : 'mixes'}`);
    return parts.length ? `Ruled out by your readings: ${parts.join(', and ')}.` : null;
  }
  /** The names of readings, as a list: "WHVP, FHVP and RA". */
  const nameList = (keys) => { const n = keys.map((k) => READINGS[k].short); return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0] || ''; };
  // (Pressures that cannot all be true together are kept and said, quietly: a wrong zero level or a slip is not a disease. Review E8.)
  const notes = (res) => (res.warnings?.length ? h('div', { class: 'fr-notes' }, res.warnings.map((w) => h('p', { class: 'fr-note' }, w.text))) : null);
  // The textbook case or the one to guess, with what the search found, once the scenarios are up (review T1, T2).
  function caseBanner(res) {
    const c = TRY_CASES.find((x) => x.id === state.caseId);
    if (!c) return null;
    const lead = res.families.find((f) => !f.redundant), play = res.play.length ? res.play : lead ? [lead] : [];
    const said = [...state.guess].filter((id) => id !== 'none').sort().join('+');
    const hit = state.guessed && play.some((f) => [...FAMILY[f.id].axes].sort().join('+') === said);
    const leadWords = play.map((f) => FAMILY[f.id].short).join(' or ');
    const picked = state.guess.size ? [...state.guess].map((id) => (id === 'none' ? 'no lesion' : LESION[id].short.toLowerCase())).join(' + ') : 'nothing';
    return h('div', { class: 'fr-case' }, h('p', { class: 'fr-sub' }, state.guessed ? 'Your guess' : 'Textbook case'),
      h('p', {}, h('b', {}, c.label + '. '), c.note),
      state.guessed ? h('p', {}, `You picked ${picked}. The search leads with ${leadWords}. ${hit ? 'That is a match.' : 'Compare what it fits with your readings below.'}`) : null);
  }
  /** Cases to try: the readings load and the scenarios come up (T1); or one to guess first, its name kept back (T2). */
  function casesView() {
    return h('div', { class: 'fr-cases' },
      h('p', { class: 'fr-q' }, 'Try a case'),
      h('p', { class: 'fr-small' }, 'Each is a textbook set of readings. The search puts the right scenario among its leaders; the model has no patient behind it.'),
      h('button', { type: 'button', class: 'ui-b ui-b-primary fr-guessgo', onclick: () => startCase(TRY_CASES[Math.floor(Math.random() * TRY_CASES.length)], true) }, 'Guess one first'),
      h('div', { class: 'fr-rg' }, h('ul', {}, TRY_CASES.map((c) => h('li', {}, h('button', { type: 'button', class: 'fr-rv', 'data-case': c.id, onclick: () => startCase(c, false) },
        h('span', { class: 'fr-rl' }, h('b', {}, c.label), h('i', {}, `${Object.keys(c.readings).length} readings`)), h('span', {}), svgIcon('chev-right', 'fr-chev')))))),
      h('div', { class: 'fr-foot' }, h('div', { class: 'fr-btns' }, h('button', { type: 'button', class: 'ui-b ui-b-secondary', onclick: () => { state.view = 'steps'; show(); } }, 'Back'))));
  }
  function startCase(c, guess) {
    state.raw = { ...c.readings }; state.caseId = c.id; state.guess = new Set(); state.guessed = false; state.open = new Set(); state.edit = false; state.back = null; state.step = 0;
    clearTimeout(askT); remote.set(entered()); lastSig = '';
    state.view = guess ? 'guess' : 'results';
    show();
  }
  /** Guess first: the readings, then the lesions the learner thinks explain them, then the scenarios. */
  function guessView() {
    const res = remote.peek(entered()), have = Object.keys(res.readings);
    const picks = ['none', ...LESION_IDS], word = (id) => (id === 'none' ? 'No lesion' : LESION[id].short);
    const reveal = h('button', { type: 'button', class: 'ui-b ui-b-primary fr-next', onclick: () => { state.guessed = true; state.view = 'results'; lastSig = ''; show(); } }, 'Show what the search finds');
    reveal.disabled = !state.guess.size;
    const pills = h('div', { class: 'fr-pick', role: 'group', 'aria-label': 'Lesions you think explain these readings' }, picks.map((id) => {
      const b = h('button', { type: 'button', class: 'fr-rc', 'aria-pressed': String(state.guess.has(id)), 'data-id': id }, word(id));
      b.addEventListener('click', () => {
        if (id === 'none') state.guess = state.guess.has('none') ? new Set() : new Set(['none']);
        else { state.guess.delete('none'); if (state.guess.has(id)) state.guess.delete(id); else if (state.guess.size < 3) state.guess.add(id); }
        for (const x of pills.children) x.setAttribute('aria-pressed', String(state.guess.has(x.dataset.id)));
        reveal.disabled = !state.guess.size;
      });
      return b;
    }));
    return h('div', { class: 'fr-guess' },
      h('p', { class: 'fr-q' }, 'Which lesion explains these readings?'),
      h('p', { class: 'fr-small' }, 'Pick up to three, or no lesion. Then see what the search finds.'),
      h('div', { class: 'fr-yr' }, h('div', { class: 'fr-chips' }, have.map((k) => h('span', { class: 'fr-rc fr-rc-static' }, `${READINGS[k].short} ${chipText(k, res.readings[k])}`)))),
      pills,
      h('div', { class: 'fr-foot' }, h('div', { class: 'fr-btns' }, h('button', { type: 'button', class: 'ui-b ui-b-secondary', onclick: () => { state.view = 'cases'; show(); } }, 'Back'), reveal)));
  }
  function resultView() {
    const res = remote.peek(entered());   // (what was entered, over the grid and every patient the refinement has added: one source, never a result left over from earlier)
    const top = res.families.filter((f) => f.status === 'best' || f.status === 'tie'), possible = res.families.filter((f) => f.status === 'possible');
    const nx = nextText(res), dropped = res.dropped, topRating = res.families[0]?.rating ?? 1;
    const poor = res.ready && !res.fit.ok, bad = poor ? (res.fit.worst.length ? res.fit.worst.map((x) => x.key) : res.fit.conflict) : [];
    const head = res.waiting ? 'Fitting the model with the TIPS.' : !res.ready ? 'Not enough readings yet.' : poor ? 'No model scenario gives all of these readings.' : res.healthy ? 'These readings are in the model’s normal range.' : res.few ? `A short list from ${res.n} readings.` : top.length > 1 ? `${top.length} scenarios fit about equally.` : 'One scenario fits best.';
    const have = Object.keys(res.readings), ruled = res.ready ? ruledOutText(res) : null;
    const kids = [
      h('p', { class: 'fr-q' }, head),
      caseBanner(res),
      res.waiting ? h('p', { class: 'fr-small' }, WAITING_WORDS) : null,
      res.facts?.tips ? h('p', { class: 'fr-fine' }, h('b', {}, 'With a TIPS. '), stentWords(res.facts)) : null,
      h('p', { class: 'fr-small' }, poor ? `The closest the model gets still misses ${bad.length ? nameList(bad) : 'several readings'} by more than the usual error. Check ${bad.length ? 'those readings' : 'the readings'} for a slip or a different zero level, or the cause may be one the model does not draw. These are the closest it gets, not scenarios that fit.` : res.healthy ? 'Every reading is within the model’s healthy range, so no lesion is needed. The model’s healthy patient is one set of readings; normal ranges in people are wider.' : res.few ? `With under ${FEW_READINGS} readings several lesions can fit, so this is what is possible, not a ranking. Each added reading narrows it.` : res.ready ? 'Each is a made-up patient built from your readings. The percentage is its relative fit, its share of the likelihood across the scenarios. Fewer lesions, each closer to healthy, rate higher. Opening one saves it under Patients as “Yours”.' : `The search needs ${RESULT_MIN} readings; ${res.n} entered.`),
      notes(res),
      // (the next reading goes straight under the head, where it teaches most)
      res.ready && nx ? h('div', { class: 'fr-next-note' }, h('span', { class: 'fr-pillnote' }, 'Next'), h('div', {}, h('p', {}, nx.lead), nx.rest.map((t) => h('p', { class: 'fr-fine' }, t)))) : null,
      have.length ? h('div', { class: 'fr-yr' }, h('p', { class: 'fr-sub' }, 'Your readings: tap one to change it'),
        h('div', { class: 'fr-chips' }, have.map((k) => h('button', { type: 'button', class: 'fr-rc', 'data-k': k, onclick: () => editReading(k, 'results') }, `${READINGS[k].short} ${chipText(k, res.readings[k])}`)))) : null,
      dropped.length ? h('p', { class: 'fr-fine fr-dropped' }, 'Left out: ' + dropped.map((d) => `${ROWS[d.key].short} (${d.why})`).join('; ') + '.') : null,
      res.ready ? h('p', { class: 'fr-fine fr-key' }, h('b', {}, 'Your readings: '), 'dark fits, grey is close, struck through does not fit.') : null,
      poor ? h('p', { class: 'fr-sub' }, 'Closest the model gets') : null,
      res.ready ? h('div', { class: 'fr-list' }, top.map((f) => card(f, res, topRating))) : null,
      // (Review T5: scenarios the model cannot tell apart are one teaching sentence, not three cards at 25%.)
      res.ready && !poor && res.tieNotes?.length ? h('div', { class: 'fr-ties' }, res.tieNotes.map((t) => h('p', { class: 'fr-fine' }, h('b', {}, 'The model cannot tell these apart. '), t.text))) : null,
      res.ready && possible.length ? h('div', { class: 'fr-also' }, h('p', { class: 'fr-sub' }, 'Also possible'), possible.map((f) => card(f, res, topRating))) : null,
      ruled ? h('p', { class: 'fr-fine' }, ruled) : null,
      res.ready || res.waiting ? h('p', { class: 'fr-fine fr-refine', 'aria-live': 'polite' }, refineText()) : null,
      h('p', { class: 'fr-fine' }, h('b', {}, 'Model scenarios, not diagnoses.'), ' Saved on this device only.'),
      h('div', { class: 'fr-foot' }, h('div', { class: 'fr-btns' }, h('button', { type: 'button', class: 'ui-b ui-b-secondary', onclick: () => { state.view = 'review'; show(); } }, 'Your readings'),
        h('button', { type: 'button', class: 'ui-b ui-b-text ui-b-quiet', onclick: startOver }, 'Start over'))),
    ];
    return h('div', { class: 'fr-results', 'data-fitting': remote.status() === 'refining' ? '1' : '0' }, kids);
  }
  const sigOf = (res) => res.families.map((f) => `${f.id}${f.status}${f.score.toFixed(1)}${JSON.stringify(f.ranges)}`).join('|') + remote.status() + remote.progress().round;

  // (11 Dec 2026: the patient a fit opens is the engine's patientFor: for a paired fit, the patient before the TIPS and then the steps that put the stent in, saved with the record)
  async function openYours(f) {
    const res = remote.peek(entered()), r = { ...res.readings }, pt = patientFor(f.id, f.best.p, res.facts);
    try { await ctx.openYours(pt.f, pt.p, r, pt.steps); closePopover(); } catch { announce('The patient could not be made right now.'); }
  }
  function startOver() { state.caseId = null; state.guess = new Set(); state.guessed = false; state.raw = {}; state.step = 0; state.view = 'steps'; state.edit = false; state.back = null; state.open = new Set(); remote.set({}); show(); }
  function go(d) {
    if (state.view === 'review') { if (d > 0) { clearTimeout(askT); remote.set(entered()); state.view = 'results'; lastSig = ''; show(); } return; }
    const to = state.step + d;
    if (state.edit || to >= STEPS.length) {
      const toResults = state.edit && state.back === 'results';
      state.edit = false; state.back = null; state.view = toResults ? 'results' : 'review';
      if (toResults) { clearTimeout(askT); remote.set(entered()); lastSig = ''; }
      show(); return;
    }
    if (to < 0) return;
    state.step = to; state.view = 'steps'; show();
  }
  const viewNow = () => (state.view === 'steps' ? stepView() : state.view === 'review' ? reviewView() : state.view === 'cases' ? casesView() : state.view === 'guess' ? guessView() : resultView());
  // The body's content swapped with the shared fade; the sheet itself never closes and opens again.
  // `focus`: a reading to put the cursor in once its step is up (a tap on it in the review).
  function show(focus = null) {
    if (!body) return;
    swapFade(body, () => {
      body.replaceChildren(viewNow());
      if (state.view === 'steps') liveParts();
      if (focus) { const t = body.querySelector(`input[data-k="${focus}"]`) || body.querySelector(`[data-k="${focus}"] button[aria-pressed="true"]`); t?.focus({ preventScroll: true }); }
    });
  }
  // While the fit runs the list holds still (dimmed, with its progress line), and is rebuilt once when it is done: the leader changes in
  // about a fifth of the cases between the grid's answer and the fitted one, so a list rebuilt every round moved under the reader (review U5).
  function onRemote() {
    if (state.view !== 'results' || !body) return;
    const line = body.querySelector('.fr-refine'), t = refineText();
    if (line && line.textContent !== t) swapText(line, t);
    if (remote.status() === 'refining') return;
    const res = remote.peek(entered()), sig = sigOf(res);
    if (sig === lastSig) return;
    lastSig = sig;
    swapFade(body, () => body.replaceChildren(resultView()), { instant: false });
  }

  return {
    open(anchor) {
      body = h('div', { class: 'fr-body' });
      el = popover(anchor, h('div', { class: 'fr' }, h('div', { class: 'fr-head' }, svgIcon('rewind', 'fr-ic'), h('b', {}, 'From readings'), h('span', {}, 'Work backward from what you measured')), body), { cls: 'fr-pop', title: 'From readings', align: 'start', onClose: () => { clearTimeout(askT); offRemote?.(); offRemote = null; body = null; el = null; } });
      if (!el) return;
      el.setAttribute('aria-label', 'From readings');
      body.replaceChildren(viewNow());
      if (state.view === 'steps') liveParts();
      offRemote = remote.on(onRemote);
    },
    close: () => closePopover(),
    dispose() { remote.dispose(); },
    // (for the tests: the state of the flow and the search it holds)
    state, remote,
  };
}
