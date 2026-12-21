// How a typed word meets a name: the one rule for Search and the menu's filter (docs/approved/search.md). Pure, so node tests reach it.
// A whole word beats the start of one, an abbreviation a physician types (PV, NSBB, EVL) counts as the word, and a typo is forgiven only when nothing matches as typed.

export const norm = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9+ ]/g, ' ');
const split = (s: string): string[] => norm(s).split(/\s+/).filter(Boolean);

/** The words a physician types for a name the app spells out, keyed by that name (a title of the search or a row of the menu). */
export const ALIASES: Readonly<Record<string, readonly string[]>> = {
  'Portal vein': ['pv', 'mpv'], 'Superior mesenteric vein': ['smv'], 'Inferior mesenteric vein': ['imv'], 'Splenic vein (proximal)': ['sv'],
  IVC: ['inferior vena cava'], 'Superior vena cava': ['svc'], 'Right hepatic vein': ['rhv'], 'Middle hepatic vein': ['mhv'], 'Left hepatic vein': ['lhv'],
  'Common hepatic artery': ['ha', 'hepatic artery'], 'Left gastric (coronary) vein': ['lgv'], 'Right portal vein': ['rpv'], 'Left portal vein': ['lpv'],
  'Left renal vein': ['lrv'], 'Right heart': ['ra', 'right atrium'],
  Propranolol: ['nsbb', 'beta blocker', 'bb'], Carvedilol: ['nsbb', 'beta blocker', 'bb'], 'Band (EVL)': ['banding', 'ligation', 'band ligation'],
  Paracentesis: ['lvp', 'tap', 'large volume'], 'Appearance: Dark': ['dark mode', 'night'], 'Appearance: Light': ['light mode'],
  'HVPG and IR': ['ppg', 'wedge', 'whvp', 'fhvp', 'catheter'], FibroScan: ['lsm', 'elastography', 'stiffness', 'vcte'], Endoscopy: ['egd', 'scope'],
  'Doppler of the portal vein': ['ultrasound', 'us', 'duplex'], 'Undo the last change': ['back'], Kidney: ['hrs', 'aki', 'renal', 'creatinine'],
  'Encephalopathy and shunting': ['he'], 'Same pressure, different kidney': ['hrs', 'aki', 'hepatorenal'],
};
export const aliasesOf = (name: string): string[] => (ALIASES[name] ?? []).map(norm);
/** Abbreviations that stand for words rather than one name ("pvt" finds every portal vein thrombosis). */
const PHRASES: Readonly<Record<string, string>> = { pvt: 'portal vein thrombosis', bcs: 'budd chiari', sos: 'sinusoidal obstruction', psvd: 'porto sinusoidal', ncph: 'non cirrhotic' };
const ONE_NAME = new Map<string, string[]>();
for (const [name, list] of Object.entries(ALIASES)) for (const a of list) { const k = norm(a); ONE_NAME.set(k, ONE_NAME.has(k) ? [] : split(name)); }
for (const [a, words] of Object.entries(PHRASES)) ONE_NAME.set(a, split(words));
/** The query with each abbreviation that names one thing spelled out ("narrow pv" reads "narrow portal vein"), or null when none does. */
export function expand(words: readonly string[]): string[] | null {
  let hit = false;
  const out = words.flatMap((w) => { const n = ONE_NAME.get(w); if (n?.length) { hit = true; return n; } return [w]; });
  return hit ? out : null;
}

/** Optimal string alignment distance (a swap of two letters is one edit: "tisp" is one from "tips"). */
export function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const row = d[i]!, up = d[i - 1]!;
      row[j] = Math.min(up[j]! + 1, row[j - 1]! + 1, up[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j]!, d[i - 2]![j - 2]! + 1);
    }
  }
  return d[a.length]![b.length]!;
}

/** A typo is forgiven in a word of four letters or more: one edit, two from seven letters (on the word, or on as much of a longer word as was typed). */
export const nearWord = (w: string, t: string): boolean => {
  if (w.length < 4 || t.length < 3) return false;
  const tol = w.length >= 7 ? 2 : 1;
  return editDistance(w, t) <= tol || (t.length > w.length && editDistance(w, t.slice(0, w.length)) <= tol);
};

/** What a name offers to be found by: the words of its title, its keywords, its aliases. */
export interface Findable { title: string[]; kw: string[]; alias: string[] }
export const findable = (title: string, kw = '', alias: readonly string[] = aliasesOf(title)): Findable => ({ title: split(title), kw: split(kw), alias: [...alias] });

/** How well one typed word meets a name, 0 for not at all. `typos` lets a near miss count (only when nothing matched as typed). */
export function wordScore(w: string, f: Findable, typos = false): number {
  if (f.title.includes(w)) return 10;
  if (f.alias.some((a) => a === w || a.split(' ').includes(w))) return 9;
  if (f.title.some((t) => t.startsWith(w))) return 8;
  if (f.kw.includes(w)) return 5;
  if (w.length >= 3 && f.kw.some((t) => t.startsWith(w))) return 4;
  if (typos && f.title.some((t) => nearWord(w, t))) return 6;
  return 0;
}

/** Every typed word must meet the name; the sum is the score, 0 when one word misses. Two words that are one alias ("beta blocker") count as that alias. */
export function score(words: readonly string[], f: Findable, typos = false): number {
  if (!words.length) return 0;
  if (words.length > 1 && f.alias.includes(words.join(' '))) return 9 * words.length;
  let s = 0;
  for (const w of words) { const v = wordScore(w, f, typos); if (!v) { s = 0; break; } s += v; }
  const x = expand(words);
  return x ? Math.max(s, score(x, f, typos)) : s;
}
