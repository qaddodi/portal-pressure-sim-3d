// Whether two review questions ask the same thing (the notes' end carries "More questions" and "Check what you remember": Circulation printed "What HVPG defines clinically significant
// portal hypertension?" in both, and "Which veins form the portal vein?" beside "Which two veins join to form the portal vein?", 14 Dec).
// Judged on the content words: the shorter question's words (at least three of them) all stand in the longer's, and the longer is at most twice as long.

const FILLER = new Set(['what', 'which', 'who', 'when', 'where', 'why', 'how', 'the', 'and', 'for', 'are', 'does', 'did', 'was', 'this', 'that', 'with', 'from', 'can', 'its', 'his', 'her']);

/** The words of a question that carry its meaning: lower case, no braces or punctuation, no fillers or words of two letters, a plural taken as its singular. */
export function contentWords(q: string): Set<string> {
  const words = q.toLowerCase().replace(/\{[^}]*\}/g, ' ').replace(/[^a-z0-9≥≤<> ]+/g, ' ').split(/\s+/)
    .filter((w) => w.length > 2 && !FILLER.has(w)).map((w) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));
  return new Set(words);
}

/** The first clause of a question, up to its first comma or " and ": "Which treatment lowers the gradient most, and which drug comes next?" asks "Which treatment lowers the gradient most". */
const stem = (q: string): string => q.split(/,| and /)[0]!;

/** True when `a` and `b` ask the same thing, or open with the same clause of four content words or more (a question and the same one with a second part added). */
export function sameQuestion(a: string, b: string): boolean {
  if (sameWhole(a, b)) return true;
  const x = stem(a), y = stem(b);
  return (x !== a || y !== b) && contentWords(x).size >= 4 && contentWords(y).size >= 4 && sameWhole(x, y);
}

function sameWhole(a: string, b: string): boolean {
  const x = contentWords(a), y = contentWords(b), [small, large] = x.size <= y.size ? [x, y] : [y, x];
  if (small.size < 3 || large.size > small.size * 2) return false;
  if ([...small].every((w) => large.has(w))) return true;
  // (a long question reworded: nine in ten of the shorter's words stand in the other, and the two are of one length, as Tipping's antibiotic question, asked on its slide and again in the check)
  return small.size >= 9 && large.size <= small.size * 1.5 && [...small].filter((w) => large.has(w)).length >= small.size * 0.9;
}

/** True when two questions with their answers ask the same thing: the questions do (above), or the answers do, four content words or more with four in five of the shorter's in the other
 *  ("Which veins form the portal vein?" and "What joins to make the portal vein?" are answered by the same two names: Circulation, Sites, every talk, 14 Dec). */
export function sameAsk(a: readonly [string, string], b: readonly [string, string]): boolean {
  if (sameQuestion(a[0], b[0])) return true;
  const x = contentWords(a[1]), y = contentWords(b[1]), [small, large] = x.size <= y.size ? [x, y] : [y, x];
  if (small.size < 4 || large.size > small.size * 1.6) return false;
  // (two different patients can end in one answer, "presinusoidal": the questions must also share two in five of their words)
  const qa = contentWords(a[0]), qb = contentWords(b[0]), qs = qa.size <= qb.size ? qa : qb, ql = qa.size <= qb.size ? qb : qa;
  if ([...qs].filter((w) => ql.has(w)).length < qs.size * 0.4) return false;
  return [...small].filter((w) => large.has(w)).length >= small.size * 0.8;
}
