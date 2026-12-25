// @ts-check

// What a slide's data card holds beside its instrument: the tiles it shows, and whether the card is the instrument alone.
// These are the pure parts, so a test can run them over every talk (presenter.js dataIn builds the card from them).

// (A chart over the days already draws its two lines from where they started to where they are, numbers and all: on a laptop
// or tablet, where the chart is always in view beside the tiles, tiles for those two would repeat it. A ladder already brackets the
// HVPG and PPG: tiles there would repeat them, rounded differently.)
// (An instrument that already shows a number large, in its own picture, never has that number again in its card's header row (Mohammad, 7 Nov 2026:
// "for fibroscan instrument cards, no need to remention the stiffness in the numbers above; redundant"): the FibroScan its stiffness (the liver's
// lsm, or on the spleen probe the spleen's ssm), the bedside monitor each of the vitals it shows. On a phone too: there the number is as big.)
// What a picture prints is one table, src/ui/cards/picture-prints.ts (4 Dec 2026, his "ALL CARDS" rule): the header row never says what its picture prints.
import { printsOf, caseCallouts } from '../../cards/picture-prints.ts';
export { caseCallouts };
/** @typedef {{ tool?: unknown, data?: unknown, tiles?: readonly string[] | null, scopeTile?: unknown, hvpgResp?: unknown }} CardSlide */
export const shownBy = (/** @type {CardSlide} */ s) => printsOf(/** @type {Parameters<typeof printsOf>[0]} */ (s));
// (onPhone is kept for the callers: the rule no longer differs on a phone)
export const ownKeys = (/** @type {CardSlide} */ s, /** @type {boolean} */ onPhone) => { void onPhone; return (s.tiles || []).filter((k) => !shownBy(s).includes(k)); };
export const tileKeys = (/** @type {CardSlide} */ s, /** @type {boolean} */ onPhone) =>
  [...ownKeys(s, onPhone), ...(s.scopeTile ? ['scope'] : []),
  ...(s.hvpgResp && !s.tiles?.includes('hvpgFall') && !shownBy(s).includes('hvpgFall') ? ['hvpgFall'] : [])];

// An instrument card is one card, one fixed size, whatever readings go with it (Mohammad, 7 Nov 2026: "get rid of tucking untucking card").
// Its readings are numbers only in the card's header row, beside its name (headKeys, bigTiles' head); no readings card stands behind it,
// there is no handle, and nothing slides out or away. So every slide with an instrument is an instrument card.
export const toolOnly = (/** @type {CardSlide | null | undefined} */ s) => !!s?.tool;
/** The readings that stand in an instrument card's header row: its tiles but for the endoscopic view, a picture (the scope ring gives that). */
export const headKeys = (/** @type {CardSlide | null | undefined} */ s, /** @type {boolean} */ onPhone) => (s?.tool && s.data ? tileKeys(s, onPhone).filter((k) => k !== 'scope') : []);
