// One unit rule for the whole figure (capture 3531bdfa F-D4: "Portal vein 18.8" beside "IVC 4.8 mmHg" on one screen).
// The solver picks a form per label, and a squeezed label sheds its unit first (shortenItem), so one tight corner
// made one label bare while its neighbours kept "mmHg". A figure's reading labels now all say the unit or none does:
// where the first solve left any of them bare, the whole figure is solved again with the bare forms only (the lens key
// says the unit once). Pure data: node judges it.
import { solveSteps, type Item, type Placement, type Form, type SolveInput, type Solved } from './solver.ts';


/** How many of the reading labels placed stand bare and how many say their unit. */
export function unitCounts(items: readonly Item[], placed: readonly Placement[]): { bare: number; whole: number } {
  const by = new Map(items.map((i) => [i.id, i]));
  let bare = 0, whole = 0;
  for (const p of placed) {
    const it = by.get(p.id);
    if (!it || !it.forms.some((f) => f.bare) || !it.forms.some((f) => !f.bare)) continue;
    if (it.forms[p.form]?.bare) bare++; else whole++;
  }
  return { bare, whole };
}

/** True when the labels placed carry the unit unevenly: some of the reading labels stand bare and some still say it. */
export function mixedUnits(items: readonly Item[], placed: readonly Placement[]): boolean {
  const n = unitCounts(items, placed);
  return n.bare > 0 && n.whole > 0;
}

/**
 * The same items with the unit gone from every reading label: each keeps only its bare forms, and its standing form is
 * found again by its words (the forms are shorter by the dropped ones, so an index would point elsewhere).
 */
export function bareItems(items: readonly Item[], full: ReadonlyMap<string, readonly Form[]>): Item[] {
  return items.map((it) => {
    const all = full.get(it.id) ?? it.forms;
    if (!all.some((f) => f.bare)) return it;
    const forms = all.filter((f) => f.bare);
    const kept = it.optional ? forms.slice(0, 1) : forms;
    const was = it.was && all[it.was.form] ? { ...it.was, form: kept.findIndex((f) => f.text === all[it.was!.form]!.text) } : undefined;
    const { was: _old, ...rest } = it;
    return { ...rest, forms: kept, ...(was && was.form >= 0 ? { was } : {}) };
  });
}

/**
 * The same items with every reading label keeping its unit: only the forms that carry it. Where the key says no unit, a figure whose labels
 * could not all keep theirs is tried again like this (the unit said on every label if nothing is lost for it), before the last resort of bare
 * labels that no key explains.
 */
export function unitItems(items: readonly Item[], full: ReadonlyMap<string, readonly Form[]>): Item[] {
  return items.map((it) => {
    const all = full.get(it.id) ?? it.forms;
    if (!all.some((f) => f.bare)) return it;
    const forms = all.filter((f) => !f.bare);
    const kept = it.optional ? forms.slice(0, 1) : forms;
    const was = it.was && all[it.was.form] ? { ...it.was, form: kept.findIndex((f) => f.text === all[it.was!.form]!.text && !all[it.was!.form]!.bare) } : undefined;
    const { was: _old, ...rest } = it;
    return { ...rest, forms: kept, ...(was && was.form >= 0 ? { was } : {}) };
  });
}

/** The same input with its labels' forms measured again (another size). */
export const withForms = (input: SolveInput, full: ReadonlyMap<string, readonly Form[]>): SolveInput =>
  ({ ...input, items: input.items.map((it) => ({ ...it, forms: (full.get(it.id) ?? it.forms).slice(0, it.optional ? 1 : undefined) })) });

/** A placement under the one unit rule, with the input it was solved from (a placement's `form` indexes that input's forms). `unit`: the key's own. */
export function* solveUnits(input: SolveInput, full: ReadonlyMap<string, readonly Form[]>, unit: string | null): Generator<void, { res: Solved; input: SolveInput }, void> {
  let res = yield* solveSteps(input), from = input;
  // (where the key says no unit, a figure with any bare reading label is tried again with the unit on every one of them, when nothing is lost for it)
  if (unit == null && unitCounts(input.items, res.placed).bare > 0) {
    const whole: SolveInput = { ...input, items: unitItems(input.items, full) }, tried = yield* solveSteps(whole);
    if (tried.placed.length >= res.placed.length && unitCounts(whole.items, tried.placed).bare === 0) { res = tried; from = whole; }
  }
  // (else all bare: where the key says the unit that is the rule, and where it says none it is the last resort)
  if (mixedUnits(from.items, res.placed)) { from = { ...input, items: bareItems(input.items, full) }; res = yield* solveSteps(from); }
  return { res, input: from };
}

// ── Who says the unit: the key or the label (owner W19, 27 Nov: "bare labels, the key says the unit") ──
// A figure's reading labels and its lens key never both say a unit and never both leave it out. The key of a lens that counts in a unit
// names it beside the lens ("Pressure mmHg"); a reading label of that unit on a slide stands bare. A reading in some other unit than the key's
// (a flow in L/min on a pressure figure) keeps its own, so it is never a bare number. The shared place: legend caption units are the table's source
// (tests/labels-unit-key.test.ts holds the two together), and readings.ts, the key's model and the label sweeps all read these two functions.
// Velocity's key says "vs normal" (its colour is relative to each vessel's normal; Mohammad, 2 Dec, one set of key words), so it names no unit and a velocity reading says its cm/s.
export const KEY_UNIT: Readonly<Record<string, string>> = { pressure: 'mmHg', drop: 'mmHg', delta: 'mmHg', since: 'mmHg', heat: 'mmHg', flow: 'L/min', oxygen: '%' };
/** The unit a label says when it says one (the key does not): the number's own words. A pressure drop or a pressure above healthy is a number in mmHg that is NOT the vessel's pressure,
 *  and a card beside it may quote the pressure itself (Two lesions 8.2: the card says 37.3 mmHg, the label 27.8 above healthy; the 13 Dec critique, H1), so a bare "mmHg" would read as
 *  two numbers for one vessel. The key says only "mmHg", so it never stands for these: the label says its own quantity (13 Dec, HVPG 13; keyStates). */
export const LENS_UNIT = { drop: 'mmHg drop', heat: 'mmHg above healthy', delta: 'mmHg change' } as const;
/** The unit a change reading says: what it is a change from. */
export const changeUnit = (cmp: boolean): string => `mmHg ${cmp ? 'vs before' : 'vs healthy'}`;

/** True where a unit names WHICH quantity its number is ("mmHg drop", "mmHg above healthy", "mmHg change", "mmHg vs healthy"):
 *  such a label never sheds it for room, bare it would read as the vessel's own pressure
 *  (Sites 3 and 8, 13 Dec audit: a squeezed label made the whole figure bare, "Portal vein 0.0" over a chart that says 14 mmHg). */
export const namesQuantity = (unit: string): boolean => /^mmHg (?:drop|above healthy|change|vs )/.test(unit);

/** The unit a lens's key names beside its name, or null where it names none (the stream lenses, velocity's "vs normal", Anatomy). */
export const keyUnit = (key: string | null | undefined): string | null => (key ? KEY_UNIT[key] ?? null : null);
/** True where the key says the unit a label would carry ("% O₂" is the key's "%"). */
/** (A unit with words after it, "mmHg drop", "mmHg above healthy", "mmHg vs healthy", names WHICH quantity the number is, and a key that only says "mmHg" never says that: Mohammad, 13 Dec, HVPG 13,
 *  "PV 10.9" beside a card's "PV 21": every label under these lenses says its own quantity, with the key showing or not.) */
export const keyStates = (key: string | null | undefined, unit: string): boolean => { const k = keyUnit(key); return !!k && unit.startsWith(k) && !unit.startsWith(`${k} `); };
/** The unit a reading label says: its own where the slide (or a tapped station) asks for one and the key does not already say it, else none. */
export const labelUnit = (o: { selected: boolean; presenting: boolean; key: string | null | undefined; unit: string }): string =>
  ((o.selected || o.presenting) && !keyStates(o.key, o.unit) ? o.unit : '');

// ── The lobule's and the sinusoid's readings (2 Dec, Mohammad: "Central vein 5.7 ... Hepatic lymph 720, need units"; he read the velocity lens's cm/s into them) ──
// These two views print the model's own pressures (mmHg) and lymph (mL/day) whatever lens colours the vessels.
// "The legend says it once" was only true where the lens's key names that very unit (pressure, drop, change, congestion: mmHg).
// Under velocity (cm/s), flow (L/min) or a lens with no unit, nothing said mmHg, so a pressure stood bare beside a key in another unit.
// One rule, for every lens, in free play and on a slide: a reading is bare only where the key in force names its own unit; otherwise it says it.
// Free play's key is the lens itself (its legend caption, the same table); a slide's key is the one it shows (none while the key leans out for the teaching card).
export const PRESSURE_UNIT = 'mmHg';
/** The unit a pressure reading in the lobule or the sinusoid says: none where the key in force already says mmHg, else mmHg. */
export const pressureSays = (o: { presenting: boolean; key: string | null | undefined; lens: string | null | undefined }): boolean =>
  !keyStates(o.presenting ? o.key : o.lens, PRESSURE_UNIT);
/** A lymph reading is in mL/day and no lens key counts in that, so it always says its unit. */
export const lymphSays = (o: { presenting: boolean; key: string | null | undefined; lens: string | null | undefined }, unit: string): boolean =>
  !keyStates(o.presenting ? o.key : o.lens, unit);
/** Any reading of the lobule or the sinusoid (the quantity its lens names, lobule/lens-reading.ts MICRO_UNIT): bare only where the key in force names its unit (Mohammad, 4 Dec, M4/M5). */
export const unitSays = (o: { presenting: boolean; key: string | null | undefined; lens: string | null | undefined }, unit: string): boolean =>
  !keyStates(o.presenting ? o.key : o.lens, unit);
