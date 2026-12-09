// The data cards that keep their own size on every slide: the layer never steps their blocks down (--pz-dk) or zooms them to their room (--pz-fit); they are held at their
// height, and the words give way instead (their title's steps, their own fit to the 12 px floor, then a few px of the figure's floor, plan.ts). The fluid balance card is one
// (Mohammad, 9 Dec 2026, iPhone, Ascites 6 and 7: "There is still a big discrepancy in size!!! I like the bigger one please": slide 7's taller words left its card less room,
// and the fit drew it smaller than on slide 6). Pure; tests/card-keeps-size.test.ts.
import type { PairStep } from './pair-ladder.ts';

/** The instruments whose card keeps its size. */
export const KEEPS_SIZE: ReadonlySet<string> = new Set(['fluid']);

/** Does the data card showing this tool keep its size? */
export const keepsSize = (tool: { kind?: unknown } | null | undefined): boolean => KEEPS_SIZE.has(String(tool?.kind ?? ''));

/** The pair's steps for such a card: the words' title steps only, never a smaller block step for the data card. */
export const stepsKeeping = (steps: readonly PairStep[], keeps: boolean): PairStep[] => (keeps ? steps.filter((s) => s.dk === 1) : [...steps]);
