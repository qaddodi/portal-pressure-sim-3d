// The 3D app's amendments to the copied ascites deck (the copy stays the 2D deck character for character; these are applied when it loads, by slide id, and tests/ascites-deck-agree.test.ts
// holds each one and fails if a re-copy moves the words it anchors on). Each makes a slide agree with itself: a card and its chart measure the same thing, a colour means what it says.

type Loose = Record<string, any>;   // eslint-disable-line @typescript-eslint/no-explicit-any
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** What each amendment says, kept apart so the test can read them. */
export const AMEND = {
  /** "No treatment, two weeks on" is compared with the paracentesis it follows, not with the tense baseline: against the baseline the refilled belly (3.3 L, under 6 L) showed a green fall. */
  tableVs: { slide: 'summary', row: 'back', vs: 'lvp' },
  /** The TIPS slide's words say the PPG (8.8) while its chart and tile plotted the portal vein pressure (15.9 to 13.7): the chart and the tile read the PPG too. */
  tipsReads: { slide: 'tips', from: 'pv', to: 'ppg' },
  /** The diuretics line said the ascites "stabilizes" while the day card (the model's own net, +190 mL/day) said it is still accumulating: the line says what the card says. */
  diureticsLine: { slide: 'diuretics', from: 'and the ascites stabilizes at {asc}.', to: 'and the ascites falls to {asc}, and reaccumulates slowly.' },
  /** The refractory slide had the same claim. */
  refractoryLine: { slide: 'refractory', from: 'Here it stabilizes at {asc}: not refractory.', to: 'Here it falls to {asc} and reaccumulates only slowly: not refractory.' },
  /** Slide 13 said the tap drains "the whole 6 L" while its own counter reads what the model took off (7.0 to 7.2 L, capture 4fb2f869): the line prints the model's own litres of the slide before it (tense), the very ones the tap takes off. */
  lvpLine: { slide: 'lvp', from: 'LVP drains the whole 6 L, and', to: 'LVP drains the whole {asc@tense}, and' },
  /** The taps named 6.5 L (the 2D belly's 6 L and a little) while the line says the whole: once the kidney was refit to renal data (7 Dec 2026) the tense belly
   *  holds 8.4 L, and a 6.5 L tap left 1.9 L behind under words that say it drained all of it. A tap with no mL drains the whole belly (the engine's host), so
   *  the LVP slide and the course chart after it both run the paracentesis to dryness, whatever the model's tense volume is. */
  lvpTap: { slides: ['lvp', 'relation'], from: 6500 },
  /** The paracentesis slide's next-day buttons: the belly is the same with and without albumin (the sodium the kidney keeps sets how fast it refills), so each line says the tile's volume and
   *  the arms differ in urine sodium and renin, the kidney's answer to the fall in arterial filling (Gines 1988, PMID 3360270; Gines 1996, PMID 8831595). The note and the answer to the slide's
   *  question said albumin slows the refilling (the model's oncotic effect on the lymph, a day-step artifact that the engine no longer has): they say what albumin does instead. */
  lvpCompare: {
    slide: 'lvp',
    lines: [
      ['A day after the paracentesis with no albumin, the urine sodium is {una} and renin is {renin}.',
        'A day after the paracentesis with no albumin, the ascites is {asc}, the urine sodium is {una} and renin is {renin}.'],
      ['With albumin given at the paracentesis, a day later the urine sodium is {una} and renin is {renin}, a smaller response.',
        'With albumin given at the paracentesis, the ascites a day later is {asc} as well, the urine sodium is {una} and renin is {renin}, a smaller response.'],
    ],
  },
  lvpNotes: {
    slide: 'lvp',
    swaps: [
      ['In the model, albumin raises the serum albumin and the plasma oncotic pressure, and the ascites reaccumulates more slowly on "Ascites returns in two weeks". ',
        'In the model, albumin raises the serum albumin, and it wears off over the following days. '
        + 'The ascites reaccumulates at the same rate with or without it, because renal sodium retention sets that rate. '],
      ['AKI and faster reaccumulation of ascites.', 'AKI and an earlier readmission.'],
    ],
  },
  lvpAsk: { slide: 'lvp', from: 'less AKI, less hyponatremia, slower reaccumulation. ', to: 'less renin activation, less hyponatremia and AKI. ' },
} as const;

/** The deck with the amendments laid on a copy (the copied module is never changed). A slide or an anchor that is not there is left alone. */
export function amendAscites<D extends { slides: readonly unknown[] }>(deck: D): D {
  const d = clone(deck) as unknown as { slides: Loose[] };
  const by = (id: string) => d.slides.find((s) => s.id === id);

  const a = AMEND.tableVs, row = by(a.slide)?.of?.find((r: Loose) => r.id === a.row);
  if (row) row.vs = a.vs;

  const t = AMEND.tipsReads, tips = by(t.slide);
  if (tips) {
    if (Array.isArray(tips.tool?.lines)) tips.tool.lines = tips.tool.lines.map((k: string) => (k === t.from ? t.to : k));
    if (Array.isArray(tips.tiles)) tips.tiles = tips.tiles.map((k: string) => (k === t.from ? t.to : k));
  }

  // (the slide's own action, and the course chart's event: the tap drains the whole belly)
  for (const id of AMEND.lvpTap.slides) {
    const s = by(id);
    for (const act of [s?.action, s?.tool?.event?.action]) if (act?.kind === 'paracentesis' && act.mL === AMEND.lvpTap.from) delete act.mL;
  }

  const lvp = by(AMEND.lvpCompare.slide);
  if (Array.isArray(lvp?.compare)) for (const [from, to] of AMEND.lvpCompare.lines) { const b = lvp.compare.find((x: Loose) => x.line === from); if (b) b.line = to; }
  if (typeof lvp?.notes === 'string') for (const [from, to] of AMEND.lvpNotes.swaps) if (lvp.notes.includes(from)) lvp.notes = lvp.notes.replace(from, to);
  if (Array.isArray(lvp?.ask)) lvp.ask = lvp.ask.map((a: unknown) => (typeof a === 'string' ? a.replace(AMEND.lvpAsk.from, AMEND.lvpAsk.to) : a));

  for (const w of [AMEND.diureticsLine, AMEND.refractoryLine, AMEND.lvpLine]) {
    const s = by(w.slide);
    if (s && typeof s.line === 'string' && s.line.includes(w.from)) s.line = s.line.replace(w.from, w.to);
  }
  return d as unknown as D;
}
