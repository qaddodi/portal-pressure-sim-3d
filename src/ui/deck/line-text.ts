// A slide's line as words with the model's numbers in it, as the slide's own tiles print them: the printed notes (handout.ts) and the Presenter view (presenter-link.ts) read it.
// Kept apart from the notes page so the Presenter view, which loads with the talk, does not carry the page with it (tests/boot-entry.test.ts).
import { parseLine, type Piece } from '../text/line.ts';
import { valueText, VALUE_PENDING, type Fp, type Place } from '../text/tokens.ts';

/** A reading as the slide's tile prints it, with its own unit ("4.8 L", "80K", "11.6 mmHg"); a dash for one not known (a printed page has no "still to come"). */
/** `place` 'paper' for the printed notes: every pressure and gradient whole there (tokens.ts paperWholeKey); the Presenter view keeps the slide's own decimals. */
export function reading(key: string, at: string | undefined, whole: boolean, fp: Fp | null, fpAt: (id: string) => Fp | null, mean = false, place: Place = 'prose', tenths = false): string {
  const v = valueText(key, at ? fpAt(at) : fp, whole && !tenths, place, mean, tenths);
  // (the number and its unit never part at a line's end: "11.6\u00a0mmHg")
  return v === VALUE_PENDING ? '—' : v.replace(/ (?=[^ ]+$)/, '\u00a0');
}

/** A slide's line as plain text with the model's numbers in it ("the HVPG is 11.6 mmHg", "the ascites 4.8 L"); a number not known prints as a dash. */
export function lineText(line: string, fp: Fp | null = null, fpAt: (id: string) => Fp | null = () => null): string {
  return parseLine(line).map((p: Piece) => {
    switch (p.t) {
      case 'value': return reading(p.key, p.at, p.decimals === 0, fp, fpAt, !!p.mean);
      case 'term': return p.label;
      case 'step': return String(p.n);
      default: return p.text;
    }
  }).join('');
}

