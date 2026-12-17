// The data cards that keep their own size on every slide: the layer never steps their blocks down (--pz-dk) or zooms them to their room (--pz-fit); they are held at their
// height, and the words give way instead (their title's steps, their own fit to the 12 px floor, then a few px of the figure's floor, plan.ts). The fluid balance card is one
// (Mohammad, 9 Dec 2026, iPhone, Ascites 6 and 7: "There is still a big discrepancy in size!!! I like the bigger one please": slide 7's taller words left its card less room,
// and the fit drew it smaller than on slide 6). Pure; tests/card-keeps-size.test.ts.
import type { PairStep } from './pair-ladder.ts';

// Every data card keeps its size (Mohammad, 16 Dec: text never shrinks; 17 Dec, the coordinator's reading of his rulings: a chart too tall for its room keeps full-size words, its plot
// flexes to the room and the card takes the rest from the figure). The fluid balance card was the first.
/** Does the data card showing this tool keep its size? Any instrument does. */
export const keepsSize = (tool: { kind?: unknown } | null | undefined): boolean => typeof tool?.kind === 'string' && tool.kind !== '';

/** The pair's steps for such a card: the words' title steps only, never a smaller block step for the data card. */
// (and the title keeps its size too, 17 Dec: a pair that does not fit at full type is cut by the split table, ui/decks/screen-cuts.ts, so no step is left but the first, none at all)
export const stepsKeeping = (steps: readonly PairStep[], keeps: boolean): PairStep[] => (keeps ? steps.filter((s) => s.dk === 1 && s.tk === 1) : [...steps]);

// The cards whose drawing follows the room the data card is given (talk/room-fit.ts: the panes and the beat by their size, the stent by its width; the path, profile, curve, SAAG and plane
// cards hold to --pz-room): beside words that do not fit at full type the drawing gives way before the words do (his 17 Dec rule, "plot flexes, text stays full size").
const FLEXES = new Set(['path', 'profile', 'curve', 'course', 'saag', 'plane', 'doppler', 'fibroscan', 'abdomen', 'hvpg', 'trace', 'stent']);
/** Does the data card showing this tool draw to its room? */
export const flexesToRoom = (tool: { kind?: unknown } | null | undefined): boolean => typeof tool?.kind === 'string' && FLEXES.has(tool.kind);
