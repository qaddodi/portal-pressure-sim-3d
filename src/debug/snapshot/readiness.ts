// What may be drawn as it stands and what may not (12 Dec): a picture of a slide whose patient has not arrived is not a picture of the slide. His iPhone run of 5c54086b took TIPS candidacy 11
// in 11.5 s with "Working this out for the patient on screen" on its card and counted it taken: a request that lands its state directly drew whatever was still moving, the missing patient
// with it. Decorative motion (a glide, a fade, a trace that never rests) may be drawn at the moment it stands; DATA that has not come may not. Pure: a Node test drives it.

/** The reasons `arriving` (capture-settle.ts) gives for motion only: the clock's own list of what moves, a CSS animation, a strip that is still filling. The CAMERA still gliding is not one of them:
 *  a picture taken half way along a move is framed wrong, so it is not drawn (the host's direct landing puts the camera at its end; one that did not get there fails and is taken again). */
const DECORATIVE = [/^moving: /, / is running on /, /^a live strip is still filling/];

/** True when the reason is about data (a patient not reached, a number not in, a card not up, a calculation running): the request must not be drawn, and the picture is failed. */
export const blocksCapture = (why: string): boolean => {
  if (!why) return false;
  // (a reason may join several, `a; b`: one that is data blocks it)
  return why.split('; ').some((w) => !DECORATIVE.some((d) => d.test(w)));
};

/** The words a card prints while its numbers are being worked out: a picture carrying one is of a slide that is not ready. */
export const PENDING_WORDS: readonly string[] = ['Working this out for the patient on screen'];
export const pendingWord = (text: string): string => PENDING_WORDS.find((w) => text.includes(w)) ?? '';

/** The pressure gradients a slide may print in more than one place (the teaching words and the ladder's own numbers): the same patient has one value of each. Longest name first. */
export const GRADIENTS: readonly string[] = ['EUS-PPG', 'HVPG', 'PPG'];

/** A decimal followed by another unit than mmHg is not a pressure: a varix of 7.3 mm, a stiffness of 22.6 kPa, a percent, a rate. Only a bare number (the ladder's) or one in mmHg reads a gradient.
 *  Next-bleed 10 of the 12 Dec run took "the HVPG, and ten months later it is back at 7.3 mm" for an HVPG of 7.3 beside the ladder's 13.5; Outflow and Prehepatic carry the same words in kPa. */
const NOT_ANOTHER_UNIT = '(?!\\s*(?:mm(?!Hg)|cm|kPa|%|mL|L\\b|mg|g/dL|/min|days?\\b|ms\\b|s\\b|kg|K\\b|bpm))';

/**
 * The numbers each card prints for each gradient (`[teach] The HVPG is 11.2 ... | [ladder] HVPG 3.2`): a reading is printed with one decimal (11.2), a threshold with none (10),
 * so only a figure with a decimal counts, within the same sentence.
 */
export function gradientReads(cards: string): Map<string, Map<string, Set<number>>> {
  const out = new Map<string, Map<string, Set<number>>>();
  // (a word joiner or a no-break space inside a name, "EUS-⁠PPG", is not a break in it)
  const clean = cards.replace(/[⁠ ​]/g, '');
  for (const part of clean.split(' | ')) {
    const m = /^\[([^\]]*)\]\s*([\s\S]*)$/.exec(part);
    const name = m?.[1] ?? '', body = m?.[2] ?? part;
    for (const g of GRADIENTS) {
      const re = new RegExp(`(?<![\\w-])${g.replace('-', '\\-')}[^.?!|]{0,90}?\\s(\\d+\\.\\d)(?!\\d)${NOT_ANOTHER_UNIT}`, 'g');
      for (const x of body.matchAll(re)) {
        const bySection = out.get(g) ?? new Map<string, Set<number>>();
        const set = bySection.get(name) ?? new Set<number>();
        set.add(Number(x[1]));
        bySection.set(name, set); out.set(g, bySection);
      }
    }
  }
  return out;
}

/** What disagrees: a gradient that two sections of the slide print, each with one value, and the values differ (by more than a rounding). A section that prints two values of a name (a
 *  comparison of two patients) is left alone. Empty when the slide is of one patient. HVPG 11 of the 12 Dec run: the words said 11.2, 12.2 and 13.1, the ladder 3.2, 15.0 and 15.7.
 *  `elsewhere`: the values the words read at OTHER slides' states (`{ppg@parallel}`, by gradient name): they are the comparison, not this slide's patient. Circuit 8 of the 70e26d70 run:
 *  "the gradient falls from a PPG of 17.5 without a stent to a PSG of 7.6" was refused for printing 17.5 beside the ladder's 7.6. */
export function inconsistentReads(cards: string, elsewhere: Readonly<Record<string, readonly number[]>> = {}): string[] {
  const bad: string[] = [];
  for (const [g, bySection] of gradientReads(cards)) {
    const away = (elsewhere[g] ?? []).map((v) => Math.round(v * 10) / 10);
    const ones = [...bySection].map(([n, s]) => [n, [...s].filter((v) => !away.includes(Math.round(v * 10) / 10))] as const)
      .filter(([, vs]) => vs.length === 1).map(([n, vs]) => [n, vs[0]!] as const);
    if (ones.length < 2) continue;
    const lo = Math.min(...ones.map(([, v]) => v)), hi = Math.max(...ones.map(([, v]) => v));
    if (hi - lo > 0.15) bad.push(`${g} is ${ones.map(([n, v]) => `${v} on the ${n || 'card'}`).join(' but ')}`);
  }
  return bad;
}
