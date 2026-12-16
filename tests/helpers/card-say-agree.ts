// A slide's card and the line the speaker says over it must say the same thing (owner, 16 Dec 2026, review CONT-01 and CONT-02: the card said "the arterial pressure changes little" while the
// say line said it "falls"; the card said "PSG" after a stent and the say line "PPG"). The say lines are written apart from the cards (src/decks/say), and tests/deck-voice.test.ts judges
// style only, so this file judges agreement: one name for the gradient beside a stent, and no opposite direction for the same reading.

/** Every string of a slide the room reads on the card: its words, question, answer, case and reading names. Not the notes (printed), a citation, an id, or the scene (no words). */
const CARD_SKIP = new Set(['notes', 'cite', 'id', 'scene', 'tiles', 'lineKey', 'lineTerms', 'terms', 'key', 'keys', 'tool', 'controls']);
export function cardStrings(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) for (const x of v) cardStrings(x, out);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!CARD_SKIP.has(k)) cardStrings(x, out);
  return out;
}

/** The gradient beside a stent is the PSG, the portal vein less the IVC; elsewhere it is the PPG (owner ruling F-17, 2 Dec 2026; src/engine/hv-flag.ts). Both are upper-case words in a line: the
 *  lower-case `ppg` of a reading token ("{ppg}") is a number, not a name. */
export const PPG_NAME = /\bPPG\b|\bportal pressure gradient\b/;
export const PSG_NAME = /\bPSG\b|\bportosystemic (?:pressure )?gradient\b/;

/** Why a say line names the gradient differently from its card, or '' when it does not: the card names the PSG (a stent is in) and the line only the PPG, or the card the PPG alone and the line the PSG. */
export function gradientNameClash(card: string, say: string): string {
  const cardPsg = PSG_NAME.test(card), cardPpg = PPG_NAME.test(card), sayPsg = PSG_NAME.test(say), sayPpg = PPG_NAME.test(say);
  if (cardPsg && sayPpg && !sayPsg) return 'the card names the PSG (a stent is in) and the say line says the PPG';
  if (cardPpg && !cardPsg && sayPsg && !sayPpg) return 'the card names the PPG and the say line says the PSG';
  return '';
}

/** A reading, with the words the card and the line use for it. */
const READINGS: ReadonlyArray<readonly [string, RegExp]> = [
  ['HVPG', /\b(?:the |her |his )?HVPG\b/],
  ['PPG', /\b(?:the |her |his )?(?:PPG|PSG|portosystemic gradient|portal pressure gradient)\b/],
  ['arterial pressure', /\b(?:the )?(?:arterial pressure|MAP|blood pressure)\b/],
  ['cardiac output', /\b(?:the )?cardiac output\b/],
  ['portal pressure', /\b(?:the )?portal (?:vein )?pressure\b/],
  ['portal flow', /\b(?:the )?portal (?:vein )?flow\b/],
];
type Dir = 'up' | 'down' | 'flat';
const UP = '(?:rises?|climbs?|increases?|goes up|is higher)', DOWN = '(?:falls?|drops?|decreases?|goes down|is lower)', FLAT = '(?:stays (?:where it was|the same|near|level|flat|normal|at)|changes little|is unchanged|does not change|barely (?:moves|changes))';
const DIRECTION = new RegExp(`^\\s*(?:then |also |both |only |only a little |a little |slightly )?(?:(${UP})|(${DOWN})|(${FLAT}))\\b`, 'i');

/** The direction each reading is said to move in one text: a reading, then a verb of direction right after it ("the HVPG falls", "the arterial pressure changes little"). A verb with an object
 *  ("carvedilol lowers the HVPG") is not read: there the reading is the object, and the direction is the verb's, which the same reading's own sentence would say. */
export function directions(text: string): Map<string, Set<Dir>> {
  const out = new Map<string, Set<Dir>>();
  for (const [name, re] of READINGS) {
    const g = new RegExp(re.source, 'g');
    for (let m = g.exec(text); m; m = g.exec(text)) {
      const d = DIRECTION.exec(text.slice(m.index + m[0].length));
      if (!d) continue;
      const dir: Dir = d[1] ? 'up' : d[2] ? 'down' : 'flat';
      if (!out.has(name)) out.set(name, new Set());
      out.get(name)!.add(dir);
    }
  }
  return out;
}

/** The readings whose direction the say line gives and the card does not (the line says it falls, the card says it rises or stays), as `reading: card up, say down`. A reading the card gives two
 *  directions for (it rises, then falls) agrees with a line that gives either. */
export function directionClashes(card: string, say: string): string[] {
  const c = directions(card), s = directions(say), out: string[] = [];
  for (const [name, sd] of s) {
    const cd = c.get(name);
    if (!cd) continue;
    for (const d of sd) if (!cd.has(d)) out.push(`${name}: card ${[...cd].join('/')}, say ${d}`);
  }
  return out;
}
