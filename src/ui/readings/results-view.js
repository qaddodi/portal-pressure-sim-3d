// @ts-check

// From readings, the results (option A, "scenario first", Mohammad's pick of 11 Dec 2026: "Ok just do it"; mocks from-readings-mocks-11dec/screen3).
// What the readings are and what is known for sure, one status line for the fit, then the scenarios best first. Scenarios the readings cannot tell apart
// stand under one rule. Each card shows its share, every lesion's fitted range as a track from mild to severe (the band is the range that fits, the tick the
// best fit) and one line of why; opened, what the model gives back for each reading entered (You, Model, Miss, a bar whose shaded middle is the usual error)
// and the settings that give it.
//
// Two layers, so the list can follow the live fit round by round without moving under the reader:
//   resultsModel(res, ctx)   the words and numbers, from the engine's rank() result alone (pure: tests read it in node)
//   buildResults(model, hk)  the DOM, built once; its update(model) writes only text, attributes and transforms into fixed slots when the next round has the
//                            same shape (the same scenarios in the same places, the same readings), and returns false when it has not, so the flow rebuilds
//                            the view under the shared fade. Every number is tabular in a fixed-width slot: a new round changes no layout.
import { h, svgIcon, swapText } from './readings-dom.ts';
/** @import { Reading, Ranked, Family, Range } from './kit/readings-types.d.ts' */
import { READINGS, READING_KEYS, MIN_READINGS, FEW_READINGS, numberText, modelText, rangeText, factsSummary } from '../../engine/hales/portal/inverse.js';
import { FAMILY, LESION, U_MIN, U_MAX } from '../../engine/hales/portal/inverse-families.js';
/** @typedef {{ isOpen?: (id: string) => boolean, toggle?: (id: string, on: boolean) => void, openPatient?: (id: string) => void, change?: () => void, startOver?: () => void }} ResultFns */
/** @typedef {ResultFns & { fold?: (item: HTMLElement, box: HTMLElement, open: boolean) => void, lead?: (Node | null)[] }} ResultHooks */

/** A reading taken after the TIPS in a paired study (the engine's READINGS: `needs: 'pair'`). */
export const isAfter = (/** @type {string} */ k) => /** @type {Readonly<Record<string, Reading>>} */ (READINGS)[k]?.needs === 'pair';
/** The before reading an after reading pairs with (its `before`). */
export const beforeOf = (/** @type {string} */ k) => /** @type {Readonly<Record<string, Reading>>} */ (READINGS)[k]?.before ?? k;

const MINUS = '−';
/** @typedef {ReturnType<typeof cardOf>} Card @typedef {ReturnType<typeof resultsModel>} Model */
const /** @type {Record<string, string>} */ STATUS_WORD = { best: 'Closest match', tie: 'Matches about equally', possible: 'Possible', out: 'Does not match' };
const COUNT = ['no lesion', 'one lesion', 'two lesions', 'three lesions'];
const NUMBER_WORD = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
/** How far a miss is drawn on the bar: three allowed errors either side; the shaded middle is one. */
export const GAUGE_SPAN = 3;
const SEVERITY_WORDS = ['mild', 'moderate', 'marked', 'severe'];
/** The severity cuts of the engine's own words (inverse-families.js severityWord): the ticks on every track. */
const SEVERITY_CUTS = [0.25, 0.5, 0.75];

// ── Words ──
const clamp01 = (/** @type {number} */ x) => Math.min(1, Math.max(0, x));
/** A severity as a place on the track, 0 at the left (the mildest the search tries) to 1 at the right. */
export const trackAt = (/** @type {number} */ u) => clamp01((u - U_MIN) / (U_MAX - U_MIN));
const decimalsOf = (/** @type {string} */ k) => (numberText(k, 1.25).split('.')[1] ?? '').length;
/** A reading's name in the table: its short name, or "<before> after TIPS" for a reading taken after the stent in a paired fit. */
export function readingName(/** @type {string} */ k) {
  if (!isAfter(k)) return /** @type {Readonly<Record<string, Reading>>} */ (READINGS)[k].short;
  const before = /** @type {Readonly<Record<string, Reading>>} */ (READINGS)[beforeOf(k)];
  return `${before ? before.short : /** @type {Readonly<Record<string, Reading>>} */ (READINGS)[k].short.replace(/ after TIPS$/, '')} after TIPS`;
}
/** The rows of the table, in screen order: the readings as entered, then the after-TIPS readings in the order of their before readings. */
export function rowKeys(/** @type {Record<string, number>} */ readings) {
  const keys = Object.keys(readings);
  const at = (/** @type {string} */ k) => READING_KEYS.indexOf(beforeOf(k));
  return [...keys.filter((k) => !isAfter(k)), ...keys.filter(isAfter).sort((a, b) => at(a) - at(b))];
}
/** Miss, the model minus you, in the reading's own unit and precision (a grade: grades up or down); '' when the model gives none. */
export function missText(/** @type {string} */ k, /** @type {number} */ you, /** @type {number | null | undefined} */ model) {
  const r = /** @type {Readonly<Record<string, Reading>>} */ (READINGS)[k];
  if (model == null || !Number.isFinite(model)) return '';
  let d;
  if (r.kind === 'grade') d = /** @type {string[]} */ (r.grades).indexOf(modelText(k, model)) - you;
  else d = model - you;
  const t = r.kind === 'grade' ? String(Math.abs(d)) : Math.abs(d).toFixed(decimalsOf(k));
  return Number(t) === 0 ? '0' : (d > 0 ? '+' : MINUS) + t;
}
const shareText = (/** @type {number} */ rating) => (rating >= 0.995 ? 'Nearly all' : rating < 0.01 ? '<1%' : `${Math.round(rating * 100)}%`);
/** A scenario's name: its lesions in words, the first capitalised ("Postsinusoidal block + cardiac congestion"). */
export function familyName(/** @type {string} */ id) {
  const parts = FAMILY[id].parts;
  if (!parts.length) return 'No lesion';
  return parts.map((/** @type {string} */ p, /** @type {number} */ i) => {
    const w = LESION[p].label.replace(/\s*\(.*\)$/, '');
    return i > 0 && /^[A-Z][a-z]/.test(w) ? w[0].toLowerCase() + w.slice(1) : w;
  }).join(' + ');
}
/** Each lesion's track, named for what it narrows; a range in the setting's own unit where one number carries it, else in severity words. */
const /** @type {Record<string, string>} */ TRACK_NAME = {
  sinus: 'Cirrhosis', presin: 'Presinusoidal', pvt: 'Portal vein clot', rhf: 'Right heart', constr: 'Pericardium',
  bcs: 'Hepatic veins', ivcweb: 'IVC stenosis', post: 'Central veins',
};
const /** @type {Record<string, { at: (u: number) => number, pct?: boolean, times?: boolean }>} */ UNIT_OF = {
  sinus: { at: (/** @type {number} */ u) => Math.round(/** @type {{ scar: number }} */ (LESION.sinus.set(u)).scar * 100), pct: true },
  presin: { at: (/** @type {number} */ u) => Math.round(/** @type {{ pre: number }} */ (LESION.presin.set(u)).pre), times: true },
  post: { at: (/** @type {number} */ u) => Math.round(/** @type {{ post: number }} */ (LESION.post.set(u)).post), times: true },
  pvt: { at: (/** @type {number} */ u) => /** @type {{ clot: number }} */ (LESION.pvt.set(u)).clot, pct: true },
  ivcweb: { at: (/** @type {number} */ u) => /** @type {{ stenosis: number }} */ (LESION.ivcweb.set(u)).stenosis, pct: true },
};
export function trackRange(/** @type {string} */ k, /** @type {Range} */ rg) {
  if (rg.whole) return 'not set';
  const unit = UNIT_OF[k];
  if (!unit) return rangeText(k, rg);
  const a = unit.at(rg.lo), b = unit.at(rg.hi), one = a === b || rg.fixed;
  if (unit.pct) return one ? `${a}%` : `${a} to ${b}%`;
  return one ? `×${a}` : `×${a} to ×${b}`;
}
/** One line of why: the reading the scenario misses most, past the usual error; or the reading that sets it above the next one; or that every reading fits. */
export function whyLine(/** @type {Family} */ f, /** @type {Ranked} */ res) {
  let worst = null;
  for (const k of Object.keys(res.readings)) {
    const r = /** @type {Readonly<Record<string, Reading>>} */ (READINGS)[k], per = f.best.per[k], model = f.best.pred[k];
    if (r.soft || r.kind === 'grade' || model == null || !(Math.abs(per) >= 1)) continue;
    if (!worst || Math.abs(per) > Math.abs(worst.per)) worst = { k, per, model };
  }
  if (worst) {
    const you = res.readings[worst.k], d = worst.model - you, gap = Math.abs(d).toFixed(decimalsOf(worst.k));
    return `Leaves ${readingName(worst.k)} at ${numberText(worst.k, worst.model, true)}, ${gap} ${d < 0 ? 'under' : 'over'} yours.`;
  }
  const w = f.why?.[0];
  if (w) return `Reaches your ${readingName(w.key)} of ${numberText(w.key, w.entered)}.`;
  return 'Every reading you entered is within the usual error.';
}

/** The table's rows for one scenario: one per reading entered. */
function backRows(/** @type {Family} */ f, /** @type {Ranked} */ res) {
  return rowKeys(res.readings).map((k) => {
    const r = /** @type {Readonly<Record<string, Reading>>} */ (READINGS)[k], you = res.readings[k], model = f.best.pred[k], per = f.best.per[k];
    const none = model == null || !Number.isFinite(model);
    // (a soft reading the model misses by more than two allowed errors is one it cannot reach: grey, and it counts for less in the fit, inverse.js effective)
    const soft = !!r.soft && Math.abs(per) > 2;
    return {
      k, name: readingName(k), unit: r.unit, you: numberText(k, you), model: none ? 'none' : numberText(k, model, true),
      miss: missText(k, you, model), at: none ? 0.5 : (Math.max(-GAUGE_SPAN, Math.min(GAUGE_SPAN, per)) + GAUGE_SPAN) / (2 * GAUGE_SPAN),
      none, soft, past: !soft && Math.abs(per) > 1,
    };
  });
}
function cardOf(/** @type {Family} */ f, /** @type {Ranked} */ res, /** @type {string} */ group) {
  const axes = /** @type {string[]} */ (FAMILY[f.id].axes), ok = res.fit.ok;
  const settings = FAMILY[f.id].settings(f.best.p).map((/** @type {{ label: string, text: string }} */ x) => `${x.label} ${x.text}`).join(' · ');
  return {
    id: f.id, group, status: f.status, name: familyName(f.id), share: ok ? shareText(f.rating) : '',
    state: `${ok ? STATUS_WORD[f.status] : 'Closest match'} · ${COUNT[axes.length]}`,
    tracks: axes.map((/** @type {string} */ k) => {
      const rg = f.ranges[k];
      return { k, label: TRACK_NAME[k] ?? LESION[k].short, lo: rg.whole ? 0 : trackAt(rg.lo), hi: rg.whole ? 1 : trackAt(rg.hi), best: trackAt(f.best.p[k]), text: trackRange(k, rg) };
    }),
    why: whyLine(f, res), rows: backRows(f, res), settings: settings || 'None changed: every setting is the healthy one.',
  };
}
const countWord = (/** @type {number} */ n) => NUMBER_WORD[n] ?? String(n);

/** The status line: one slot, one line, whatever the fit is doing. */
export function statusText(/** @type {string | undefined} */ status, /** @type {number} */ round, /** @type {number} */ rounds) {
  if (status === 'refining') return `Fitting on the model, round ${Math.min(rounds, Math.max(1, round + 1))} of ${rounds}. This list will update.`;
  if (status === 'done') return 'Checked on the full model: what opens is what was fitted.';
  if (status === 'library') return 'Searched the grid only; the finer fit is not available here.';
  return '';
}

function nextOf(/** @type {Ranked} */ res) {
  const nx = res.next;
  if (!nx) return null;
  const name = (/** @type {string} */ id) => familyName(id).toLowerCase().replace(/\bivc\b/g, 'IVC');
  if (nx.verdict === 'none') {
    const rest = res.play.map((/** @type {Family} */ f) => `${familyName(f.id)}: ${FAMILY[f.id].outside}`);
    return { kicker: 'Next reading', text: 'No reading this model makes would split them.', rest };
  }
  const r = /** @type {Readonly<Record<string, Reading>>} */ (READINGS)[nx.key], [a, b] = /** @type {string[]} */ (nx.pair);
  const val = (/** @type {string} */ id) => { const v = nx.by.find((/** @type {{ id: string, value: number | null }} */ x) => x.id === id)?.value; return v == null ? null : modelText(nx.key, v); };
  const va = val(a), vb = val(b);
  const gives = va && vb ? `: the ${name(a)} gives about ${va}, the ${name(b)} about ${vb}` : '';
  if (nx.verdict === 'splits') return { kicker: 'Next reading to take', text: `${r.label}. It would split the ${name(a)} from the ${name(b)}${gives}.`, rest: [] };
  return { kicker: 'Next reading to take', text: `${r.label} helps only a little${gives}.`, rest: [] };
}

/**
 * The results in words and numbers. `ctx`: { status, round, rounds } from the live fit (inverse-remote), `raw` what was typed (for the facts until the engine
 * sync), `ruled` the ruled-out line the flow words and `waitingWords` what it says while a stent's patients are run.
 */
export function resultsModel(/** @type {Ranked} */ res, ctx = /** @type {{ status?: string, round?: number, rounds?: number, raw?: object, ruled?: string, waitingWords?: string }} */ ({})) {
  const have = rowKeys(res.readings);
  const top = res.families.filter((/** @type {Family} */ f) => f.status === 'best' || f.status === 'tie');
  const possible = res.families.filter((/** @type {Family} */ f) => f.status === 'possible');
  const poor = res.ready && !res.fit.ok;
  const leaders = poor ? res.families.filter((/** @type {Family} */ f) => !f.redundant).slice(0, Math.max(1, top.length)) : top;
  const tie = res.ready && !poor && top.length > 1;
  const tick = 'Each lesion below is a range that fits, with a tick at the best fit.';
  let head, sub;
  if (res.waiting) {
    head = 'Fitting the model with the TIPS';
    sub = ctx.waitingWords ?? '';
  } else if (!res.ready) {
    head = 'Not enough readings yet';
    sub = `The search needs ${MIN_READINGS} readings; ${res.n} entered.`;
  } else if (poor) {
    const bad = res.fit.worst.length ? res.fit.worst.map((/** @type {{ key: string }} */ x) => x.key) : res.fit.conflict;
    const names = bad.map(readingName), list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
    head = 'No model scenario gives all of these readings';
    sub = `The closest the model gets still misses ${list || 'several readings'} by more than the usual error. Check ${list ? 'those readings' : 'the readings'} `
      + 'for a slip or a different zero level, or the cause may be one the model does not draw.';
  } else if (res.healthy) {
    head = 'These readings are in the model’s normal range';
    sub = 'No lesion is needed. The model’s healthy patient is one set of readings; normal ranges in people are wider.';
  } else if (res.few) {
    head = `A short list from ${res.n} readings`;
    sub = `With under ${FEW_READINGS} readings several lesions can fit, so this is what is possible, not a ranking. ${tick}`;
  } else if (tie) {
    head = `${countWord(top.length)} scenarios match about equally`;
    sub = `The readings cannot pick one. ${tick}`;
  } else {
    head = 'One scenario is the closest match';
    sub = tick;
  }
  const ready = res.ready && !res.waiting;
  const cards = !ready ? [] : [
    ...leaders.map((/** @type {Family} */ f) => cardOf(f, res, tie ? 'tie' : 'lead')),
    ...(poor ? [] : possible.map((/** @type {Family} */ f) => cardOf(f, res, 'also'))),
  ];
  // (what is held as given, in the engine's words: factsSummary of the normalised facts)
  const known = factsSummary(res.facts).held;
  return {
    readings: have.map((k) => `${readingName(k)} ${numberText(k, res.readings[k])}`).join(' · '),
    known: known.join(' · '),
    dropped: res.dropped.length ? 'Left out: ' + res.dropped
      .map((/** @type {Ranked['dropped'][number]} */ d) => `${/** @type {Readonly<Record<string, Reading>>} */ (READINGS)[d.key]?.short ?? d.key} (${d.why})`).join('; ') + '.' : '',
    status: statusText(ctx.status, ctx.round ?? 0, ctx.rounds ?? 0),
    head, sub,
    axis: cards.some((c) => c.tracks.length > 0),
    tieNotes: tie ? (res.tieNotes ?? []).map((/** @type {{ text: string }} */ t) => t.text) : [],
    cards,
    softNote: have.some((/** @type {string} */ k) => /** @type {Readonly<Record<string, Reading>>} */ (READINGS)[k].soft),
    next: ready && !poor ? nextOf(res) : null,
    ruled: ctx.ruled ?? '',
  };
}

/** What must match for a new round to be written into the view already up: anything else is a new view. */
export const shapeOf = (/** @type {Model} */ m) => JSON.stringify([
  m.readings, !!m.known, !!m.dropped, m.axis, m.tieNotes.length, m.softNote, !!m.ruled,
  m.cards.map((c) => [c.id, c.group, c.tracks.map((t) => t.k), c.rows.map((r) => r.k)]),
  m.next ? [m.next.kicker, m.next.rest.length] : null,
]);

// ── The view ──
const kicker = (/** @type {string} */ t) => h('p', { class: 'frr-k' }, t);
// (a range of one value is a band too thin to see under its tick, kept inside the track at the right end as at the left)
const bandForm = (/** @type {number} */ lo, /** @type {number} */ hi) =>
  { const w = Math.max(0.001, hi - lo); return `translateX(${(Math.min(lo, 1 - w) * 100).toFixed(2)}%) scaleX(${w.toFixed(4)})`; };
const atForm = (/** @type {number} */ x) => `translateX(${(x * 100).toFixed(2)}%)`;
/** Text into a slot: a number is written in place (tabular, fixed slot); words that change cross-fade. */
function put(/** @type {HTMLElement} */ el, /** @type {string} */ t, words = false) {
  if (el.textContent === t) return;
  if (words) swapText(el, t); else el.textContent = t;
}

function trackEl(/** @type {Card['tracks'][number]} */ t) {
  const band = h('span', { class: 'frr-band' }), tick = h('span', { class: 'frr-at' }, h('i', {}));
  band.style.transform = bandForm(t.lo, t.hi); tick.style.transform = atForm(t.best);
  const cuts = SEVERITY_CUTS.map((u) => { const c = h('i', { class: 'frr-cut' }); c.style.transform = atForm(trackAt(u)); return c; });
  const text = h('span', { class: 'frr-tx' }, t.text);
  const row = h('span', { class: 'frr-lz', 'data-k': t.k }, h('span', { class: 'frr-tl' }, t.label), h('span', { class: 'frr-tr', 'aria-hidden': 'true' }, cuts, band, tick), text);
  return { row, band, tick, text };
}
function backRowEl(/** @type {Card['rows'][number]} */ r) {
  const you = h('span', { class: 'frr-you' }, r.you), mod = h('span', { class: 'frr-mod' }, r.model), miss = h('span', { class: 'frr-miss' }, r.miss);
  const tick = h('span', { class: 'frr-at' }, h('i', {}));
  tick.style.transform = atForm(r.at);
  const row = h('div', { class: 'frr-r', role: 'row', 'data-k': r.k, 'data-soft': r.soft ? '1' : '0', 'data-past': r.past ? '1' : '0', 'data-none': r.none ? '1' : '0' },
    h('span', { class: 'frr-rn', role: 'rowheader' }, h('b', {}, r.name), r.unit ? h('i', {}, r.unit) : null), you, mod, miss,
    h('span', { class: 'frr-g', 'aria-hidden': 'true' }, h('i', { class: 'frr-gm' }), tick));
  return { row, mod, miss, tick };
}
function cardEl(/** @type {Card} */ c, /** @type {Model} */ m, /** @type {ResultHooks} */ hk) {
  const open = !!hk.isOpen?.(c.id);
  const share = h('span', { class: 'frr-pc' }, c.share), state = h('span', { class: 'frr-st' }, c.state), why = h('span', { class: 'frr-why' }, c.why);
  const tracks = c.tracks.map(trackEl);
  const head = h('button', { type: 'button', class: 'frr-h', 'aria-expanded': String(open) },
    h('span', { class: 'frr-nl' }, h('span', { class: 'frr-nm' }, c.name), share), state,
    tracks.length ? h('span', { class: 'frr-lzs' }, tracks.map((t) => t.row)) : null, why, svgIcon('chev-right', 'fr-chev'));
  const rows = c.rows.map(backRowEl);
  const note = `${m.softNote ? 'Grey: the model cannot reach this reading, so it counts for less in the fit. ' : ''}Miss is the model minus you. The shaded middle of the bar is the usual error.`;
  const settings = h('p', { class: 'frr-set' }, c.settings);
  const detail = h('div', { class: 'frr-cd' },
    kicker('The model gives back'),
    h('div', { class: 'frr-tab', role: 'table', 'aria-label': 'What the model gives back for each reading you entered' },
      h('div', { class: 'frr-r frr-rh', role: 'row' }, ['Reading', 'You', 'Model', 'Miss', ''].map((t) => h('span', { role: 'columnheader' }, t))),
      rows.map((r) => r.row)),
    h('p', { class: 'fr-fine' }, note),
    kicker('Settings that give this'), settings,
    // (secondary on every card: several cards can be open at once, and a surface has one primary or none; 3 Dec review 06 B-20)
    h('div', { class: 'fr-acts' }, h('button', { type: 'button', class: 'ui-b ui-b-secondary', onclick: () => hk.openPatient?.(c.id) }, 'Open as patient')));
  const box = h('div', { class: 'fr-cb' + (open ? ' on' : '') }, detail);
  const art = h('article', { class: 'frr-card', 'data-f': c.id, 'data-s': c.status }, head, box);
  head.addEventListener('click', () => {
    const on = !box.classList.contains('on');
    head.setAttribute('aria-expanded', String(on));
    hk.toggle?.(c.id, on);
    if (hk.fold) hk.fold(art, box, on); else box.classList.toggle('on', on);
  });
  return { el: art, share, state, why, tracks, rows, settings, art };
}

/**
 * The results view. `hk`: { isOpen(id), toggle(id, open), fold(item, box, open), openPatient(id), change(), startOver(), lead: [nodes above the list] }.
 * Returns { el, update(model) }: update writes a new round into the slots and returns true, or returns false when the shape changed (the flow rebuilds).
 */
export function buildResults(/** @type {Model} */ m, hk = /** @type {ResultHooks} */ ({})) {
  const shape = shapeOf(m);
  const status = h('p', { class: 'frr-status', 'aria-live': 'polite' }, m.status);
  const head = h('p', { class: 'frr-head' }, m.head), sub = h('p', { class: 'frr-sub' }, m.sub);
  const cards = m.cards.map((c) => cardEl(c, m, hk));
  const byGroup = (/** @type {string} */ g) => cards.filter((_, i) => m.cards[i].group === g).map((c) => c.el);
  const tieNotes = m.tieNotes.map((t) => h('p', { class: 'fr-fine' }, t));
  const nextText = m.next ? h('p', { class: 'frr-nx' }, m.next.text) : null;
  const ruled = m.ruled ? h('p', { class: 'fr-fine' }, m.ruled) : null;
  const tie = byGroup('tie'), lead = byGroup('lead'), also = byGroup('also');
  const el = h('div', { class: 'fr-results frr' },
    h('div', { class: 'frr-top' },
      kicker('Your readings'), h('p', { class: 'frr-v' }, m.readings),
      m.known ? [kicker('Known for sure'), h('p', { class: 'frr-v' }, m.known)] : null,
      m.dropped ? h('p', { class: 'fr-fine' }, m.dropped) : null),
    status,
    hk.lead ?? null,
    h('div', { class: 'frr-intro' }, head, sub),
    m.axis ? h('div', { class: 'frr-axis', 'aria-hidden': 'true' }, h('span', {}), h('span', { class: 'frr-aw' }, SEVERITY_WORDS.map((w) => h('span', {}, w))), h('span', {})) : null,
    tie.length ? h('section', { class: 'frr-tie', 'aria-label': 'Your readings cannot tell these apart' }, kicker('Your readings cannot tell these apart'), tieNotes, tie) : null,
    lead.length ? h('div', { class: 'frr-list' }, lead) : null,
    also.length ? h('section', { class: 'frr-also', 'aria-label': 'Also considered' }, kicker('Also considered'), also) : null,
    m.next ? h('div', { class: 'frr-next' }, kicker(m.next.kicker), nextText, m.next.rest.map((t) => h('p', { class: 'fr-fine' }, t))) : null,
    ruled,
    h('p', { class: 'fr-fine' }, h('b', {}, 'Model scenarios, not diagnoses.'), ' Saved on this device only.'),
    h('div', { class: 'fr-foot' }, h('div', { class: 'fr-btns' },
      h('button', { type: 'button', class: 'ui-b ui-b-secondary', onclick: () => hk.change?.() }, 'Change a reading'),
      hk.startOver ? h('button', { type: 'button', class: 'ui-b ui-b-text ui-b-quiet frr-over', onclick: () => hk.startOver?.() }, 'Start over') : null)));

  function update(/** @type {Model} */ n) {
    if (shapeOf(n) !== shape) return false;
    put(status, n.status, true); put(head, n.head, true); put(sub, n.sub, true);
    n.tieNotes.forEach((t, i) => put(tieNotes[i], t, true));
    if (nextText) put(nextText, /** @type {NonNullable<Model['next']>} */ (n.next).text, true);
    if (ruled) put(ruled, n.ruled, true);
    n.cards.forEach((c, i) => {
      const v = cards[i];
      v.art.dataset.s = c.status;
      put(v.share, c.share); put(v.state, c.state, true); put(v.why, c.why, true); put(v.settings, c.settings, true);
      c.tracks.forEach((t, j) => { const tv = v.tracks[j]; tv.band.style.transform = bandForm(t.lo, t.hi); tv.tick.style.transform = atForm(t.best); put(tv.text, t.text); });
      c.rows.forEach((r, j) => {
        const rv = v.rows[j];
        put(rv.mod, r.model); put(rv.miss, r.miss); rv.tick.style.transform = atForm(r.at);
        rv.row.dataset.soft = r.soft ? '1' : '0'; rv.row.dataset.past = r.past ? '1' : '0'; rv.row.dataset.none = r.none ? '1' : '0';
      });
    });
    return true;
  }
  return { el, update };
}
