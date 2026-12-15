// Day 0 of a time-lapse, as ONE rule for every talk (owner, 15 Dec 2026: "Day 0 means the state BEFORE treatment in printed figures and charts"). A slide that plays days from the slide before
// (no patient of its own) begins them from that slide's settled state: the figure's own days play from it (lapse.ts lapseStart), the chart's day 0 is it, and so is every number printed
// at day 0. The engine's own `start` for such a slide is the state the instant AFTER its parameters or action took hold (two lesions "Unclot": the vein opened, PV 33.6 against the 37.3 before),
// which is no day 0: the panel read 34 under a chart that read 37. A slide with a patient of its own (a preset) begins at that patient's start, which no treatment of an earlier slide
// precedes. No imports: the rule is read by the app, the notes and the node tests alike.

/** The fingerprint a time-lapse's day 0 shows: `own` the engine's start of the slide (its params set and settled, no day run), `before` the settled state of the slide before.
 *  A slide with a patient of its own (`hasPreset`) starts at its own start; any other at the state before its treatment, and at its own start only where there is no slide before. */
export function dayZeroFp<F>(own: F | null | undefined, before: F | null | undefined, hasPreset: boolean): F | null {
  return (hasPreset ? own ?? before : before ?? own) ?? null;
}
