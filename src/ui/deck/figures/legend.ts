// A figure's legend in the Lecture notes, as a textbook sets one (owner, 14 Dec 2026: "real figure legends that say what the figure shows: Fig. N, a short title, then one sentence"):
// a short title (what is drawn, and what the colour counts), then one sentence that says how the picture is drawn, what the colours are and which structures carry a name. Pure: every word
// is the app's own (the view and lens of the block's slide, the lens key's words, the names the figure carries); nothing is a clinical claim.
import type { KeyModel } from '../../../scene/labels/key.ts';

/** What each view draws, as the title names it, and as the sentence says it. */
const VIEW: Record<string, { title: string; seen: string }> = {
  body: { title: 'Portal circulation', seen: 'The portal veins in the abdomen, seen from the front' },
  lobule: { title: 'Liver lobule', seen: 'A liver lobule in section' },
  sinusoid: { title: 'Hepatic sinusoid', seen: 'A hepatic sinusoid and the cells that line it, in section' },
  circuit: { title: 'Portal circuit', seen: 'The portal circuit as a diagram' },
};
/** A slide with no scene but a named shot (the catheter slides). */
const SHOT: Record<string, { title: string; seen: string }> = {
  route: { title: 'Catheter route', seen: 'The catheter\'s route from the neck to the hepatic veins' },
  free: { title: 'Hepatic veins', seen: 'The hepatic veins and the inferior vena cava with the catheter tip free' },
  wedge: { title: 'Wedged catheter', seen: 'The balloon catheter wedged in a hepatic vein' },
  hvpg: { title: 'Hepatic vein catheter', seen: 'The catheter in the hepatic veins for the HVPG' },
};

/** The short names the colour keys use, said in full under the figure (a key's swatch reads "Superior mesenteric", not "SMV"; handout.ts figKeyHTML) and in a legend's list. */
export const SWATCH_WORDS: Record<string, string> = { SMV: 'Superior mesenteric', IMV: 'Inferior mesenteric', SV: 'Splenic', HA: 'Hepatic artery', Sys: 'Systemic' };
const ABBR: Record<string, string> = Object.fromEntries(Object.entries(SWATCH_WORDS).map(([k, v]) => [k, plainName(v)]));

/** The abbreviations the names on a figure use, said in full in its legend. */
const GLOSS: Record<string, string> = { IVC: 'inferior vena cava', SVC: 'superior vena cava', RA: 'right atrium', PV: 'portal vein', HVPG: 'hepatic venous pressure gradient',
  WHVP: 'wedged hepatic venous pressure', FHVP: 'free hepatic venous pressure', PPG: 'portal pressure gradient' };

/** How each lens's colour is said after "colored by". The ramp lenses give their scale in the key under the figure; the others say their colours here. */
const COLOUR: Record<string, string> = {
  pressure: 'pressure', flow: 'flow volume', velocity: 'blood velocity against normal', heat: 'congestion, the pressure above its healthy value', drop: 'pressure drop',
  delta: 'the change in pressure', since: 'the change in pressure', oxygen: 'blood oxygen', direction: 'flow direction', firstpass: 'the first pass through the liver',
  system: 'the system each vessel belongs to', origin: 'where each stream of blood comes from',
};

/** A name as running text: its first letter lower case, a long all-capital name (SPLEEN) in lower case, an abbreviation (IVC, RHV) kept. */
export function plainName(t: string): string {
  const w = t.trim();
  if (!w) return '';
  if (/^[A-Z]{5,}$/.test(w.replace(/\s/g, ''))) return w.toLowerCase();
  return /^[A-Z][a-z]/.test(w) ? w[0]!.toLowerCase() + w.slice(1) : w;
}

const unesc = (t: string): string => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const isReading = (w: string): boolean => /^[\d.,+−–<>≥≤~-]/.test(w) && /\d/.test(w);

/** The names a figure's SVG carries (svg.ts: each name a `<g data-name>` of texts, each text twice, its halo and its letters), without their readings, from the top of the figure down. */
export function namesOf(svg: string): string[] {
  const found: { y: number; x: number; name: string }[] = [];
  for (const g of svg.matchAll(/<g data-name="([^"]*)">(.*?)<\/g>/g)) {
    const [bx = 0, by = 0] = g[1]!.split(' ').map(Number), seen = new Set<string>(), words: string[] = [];
    for (const t of g[2]!.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*>([^<]*)<\/text>/g)) {
      const key = `${t[1]} ${t[2]}`;
      if (seen.has(key)) continue;
      seen.add(key);
      words.push(unesc(t[3]!).trim());
    }
    // (a name set letter by letter, SPLEEN, is one word; a name ends where its reading begins)
    const head: string[] = [];
    for (const w of words) { if (isReading(w)) break; if (w) head.push(w); }
    const name = (head.length > 1 && head.every((w) => w.length === 1) ? head.join('') : head.join(' ')).trim();
    if (name && /[A-Za-z]/.test(name)) found.push({ y: by, x: bx, name });
  }
  const out: string[] = [];
  for (const f of found.sort((a, b) => a.y - b.y || a.x - b.x)) {
    const n = plainName(f.name);
    if (n && !out.some((o) => o.toLowerCase() === n.toLowerCase())) out.push(n);
  }
  return out;
}

/** A name of the portal system or the organs it drains: a figure carrying one shows the portal circulation. */
const PORTAL_SYSTEM = /portal|mesenteric|splenic|gastric|spleen|stomach|kidney|colon|bowel|liver|esophag/i;
const list = (xs: readonly string[]): string => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
export interface LegendIn {
  /** the slide's view (body, lobule, sinusoid, circuit), or null for a slide with a named shot only */
  view: string | null;
  shot?: string | null;
  lens: string | null;
  /** the lens's key (scene/labels/key.ts keyModel), when the lens colours the figure */
  key: KeyModel | null;
  /** the names the figure carries (namesOf) */
  names: readonly string[];
  /** the kind of the slide's instrument, when the picture is of what the instrument does (the FibroScan's probe on the right lobe) */
  tool?: string | null;
}
export interface Legend { title: string; sentence: string }

/** The legend of a figure: its title and its one sentence. */
export function legendOf(i: LegendIn): Legend {
  let v = (i.view ? VIEW[i.view] : null) ?? (i.shot ? SHOT[i.shot] : null) ?? VIEW.body!;
  const k = i.key, lens = i.lens ?? '';
  // (a body view whose names carry nothing of the portal system is a close view of other structures, the hepatic veins and the heart: the legend says what is shown, not the whole abdomen)
  if (v === VIEW.body && i.names.length >= 2 && !i.names.some((n) => PORTAL_SYSTEM.test(n))) {
    const shown = i.names.slice(0, 3), cap = (t: string): string => t[0]!.toUpperCase() + t.slice(1);
    v = { title: cap(list(shown.slice(0, 2))), seen: `${cap(list(shown))}, shown close up` };
  }
  // (a slide that measures stiffness draws the probe and its shear wave: the legend says that, not the portal veins in the abdomen; audit item 6d, 14 Dec 2026)
  if (v === VIEW.body && i.tool === 'fibroscan')
    v = { title: 'Transient elastography', seen: 'The FibroScan probe over the liver and the shear wave it sends in, seen from the front' };
  const title = k ? `${v.title}, ${k.name.toLowerCase().replace(/, not ammonia$/, '')}` : v.title;
  let colour = '';
  if (k) {
    if (lens === 'origin' && k.swatches) {
      colour = 'each vein keeps the color of its source';
    } else if (lens === 'firstpass' && k.swatches) {
      colour = `vessels colored by ${COLOUR.firstpass}: ${list(k.swatches.map((s) => ABBR[s.label] ?? plainName(s.label)))}`;
    } else if (k.swatches) {
      colour = `vessels colored by ${COLOUR[lens] ?? k.name.toLowerCase()}: ${list(k.swatches.map((s) => plainName(s.label)))}`;
    } else {
      colour = `vessels colored by ${COLOUR[lens] ?? k.name.toLowerCase()}`;
    }
  }
  // (an abbreviation the figure's names carry is said in full once)
  const gloss = i.names.filter((n) => GLOSS[n]).map((n) => `${n} is the ${GLOSS[n]}`);
  const sentence = [v.seen, colour, gloss.length ? list(gloss) : ''].filter(Boolean).join('; ');
  return { title, sentence: `${sentence}.` };
}
