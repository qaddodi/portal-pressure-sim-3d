// A figure's legend in the Lecture notes, as a textbook sets one (owner, 14 Dec 2026: "real figure legends that say what the figure shows: Fig. N, a short title, then one sentence"):
// a short title (what is drawn, and what the colour counts), then one sentence that says how the picture is drawn, what the colours are and which structures carry a name. Pure: every word
// is the app's own (the view and lens of the block's slide, the lens key's words, the names the figure carries); nothing is a clinical claim.
import type { KeyModel } from '../../../scene/labels/key.ts';
import { LENS_TOKENS } from '../../../scene/lenses/tokens.copied.ts';
import { LOBULE_PALETTES } from '../../../scene/lobule/tones.ts';
import type { ArteryShown } from './group.ts';
import { CAUSES } from '../../../decks/names.ts';

/** The artery a picture shows keeps its own red under every lens (scene/lenses/model.ts isArtery; the lobule's arteriole, lobule/ink.ts), so beside a colour SCALE its red could be read as the
 *  scale's top. The owner's pick (14 Dec 2026, "Keep red, name it"): the key names it with a swatch of its own red, in the Light look the notes print in, and the legend's sentence ends saying so.
 *  The colour is the one the scene draws it in: the body's and the Circuit's artery the lens tokens' `artery`, the lobule's arteriole the lobule's own tone. */
export const ARTERY_NAME: Record<ArteryShown, string> = { artery: 'Hepatic artery', arteriole: 'Hepatic arteriole' };
export function arteryKey(kind: ArteryShown): { colour: string; label: string } {
  const colour = kind === 'artery' ? LENS_TOKENS.light.artery : (LOBULE_PALETTES.light.tones as Record<string, string>).artery!;
  return { colour, label: `${ARTERY_NAME[kind]} (not on this scale)` };
}

/** A shot that frames a part of the body, not the whole figure: the scene's camera (`SlideScene.shot.half`, scene/camera/shots.ts) looks at less than one unit either way, where the whole figure
 *  is about 1.1 by 1.8 (the torso) and the catheter shots 0.8 to 1.1. A legend of such a picture says "close", never "the portal veins in the abdomen"
 *  (14 Dec 2026, TIPS Fig. 9: the stent in the liver). */
export const CLOSE_HALF = 1;
export const isCloseShot = (shot: { half?: readonly number[] } | null | undefined): boolean => !!shot?.half && shot.half.length === 2 && Math.max(...shot.half) < CLOSE_HALF;

/** A name as the middle of a sentence: its first letter lower case, unless it carries another capital (Budd–Chiari, an abbreviation). */
export const midSentence = (t: string): string => { const w = t.trim(); return !w || /[A-Z]/.test(w.slice(1)) ? w : w[0]!.toLowerCase() + w.slice(1); };
/** The cause a slide stands for, from its title ("Portal vein thrombosis (PVT)", "Right heart failure"): the patient its picture is of. Never from its level (`Slide.site`): that is where the highest
 *  lesion sits, so a patient with two (two-lesions "Clot and heart failure", level cardiac) was "in right heart failure" in the caption of a picture of the clot too (design lead, 15 Dec 2026). */
export function slideCause(slide: { title?: string } | null | undefined): string {
  const title = (slide?.title ?? '').toLowerCase(), cause = CAUSES.find((c) => title.includes(c.long.toLowerCase()));
  return cause ? midSentence(cause.long) : '';
}
/** Who a picture is of, in words for a caption's "in ...": the case it names itself (a ladder's cell, `data-name`); with `slide`, else the patient of the slide it stands
 *  on ('' when it has neither). */
export function chartSubject(svg: string, slide?: { title?: string } | null): string {
  const named = /^<svg [^>]*data-name="([^"]*)"/.exec(svg)?.[1];
  return named ? midSentence(unesc(named)) : slide ? slideCause(slide) : '';
}

/** What each view draws, as the title names it, and as the sentence says it: the sentence says how it is seen and never the title's own words again
 *  ("Liver lobule. A liver lobule in section"; tests/notes-captions.test.ts). */
const VIEW: Record<string, { title: string; seen: string }> = {
  body: { title: 'Portal circulation', seen: 'The portal veins in the abdomen, seen from the front' },
  lobule: { title: 'Liver lobule', seen: 'Seen in section' },
  sinusoid: { title: 'Hepatic sinusoid', seen: 'Seen in section, with the cells that line it' },
  circuit: { title: 'Portal circuit', seen: 'Drawn as a diagram' },
};
/** A slide with no scene but a named shot (the catheter slides). */
const SHOT: Record<string, { title: string; seen: string }> = {
  route: { title: 'Catheter route', seen: 'From the neck to the hepatic veins' },
  free: { title: 'Hepatic veins', seen: 'With the inferior vena cava and the catheter tip free' },
  wedge: { title: 'Wedged catheter', seen: 'The balloon blown up in a hepatic vein' },
  hvpg: { title: 'Hepatic vein catheter', seen: 'Placed in the liver\'s veins for the HVPG' },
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

/** Words a figure prints that name no structure: a reading's unit ("mmHg above healthy"), "No reading". */
const NOT_A_NAME = /^(mmHg\b|no (reading|flow|signal)\b|above healthy|vs healthy)/i;

/** The names a figure's SVG carries (svg.ts: each name a `<g data-name>` of texts, each text twice, its halo and its letters), without their readings, from the top of the figure down. */
export function namesOf(svg: string): string[] {
  const found: { y: number; x: number; name: string }[] = [];
  // (a name group carries data-anchor, data-marker or data-rank after its box: svg.ts figureSvg)
  for (const g of svg.matchAll(/<g data-name="([^"]*)"[^>]*>(.*?)<\/g>/g)) {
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
    // (and a name one text of letters set a space apart, "S P L E E N", is the word again: a name is never read letter by letter)
    const said = head.join(' '), spaced = /^\S( \S){3,}$/u.test(said);
    const name = (head.length > 1 && head.every((w) => w.length === 1) ? head.join('') : spaced ? said.replace(/ /g, '') : said).trim();
    if (name && /[A-Za-z]/.test(name) && !NOT_A_NAME.test(name)) found.push({ y: by, x: bx, name });
  }
  const out: string[] = [];
  for (const f of found.sort((a, b) => a.y - b.y || a.x - b.x)) {
    const n = plainName(f.name);
    if (n && !out.some((o) => o.toLowerCase() === n.toLowerCase())) out.push(n);
  }
  return out;
}

/** A vein of the portal system or a shunt from it: a figure naming one shows the portal circulation. The organs it drains are context, not the subject (hvpg Fig. 15). */
const PORTAL_SYSTEM = /portal|mesenteric|splenic|gastric|collateral|shunt|varix|varices|coronary|^(?:PV|MPV|LPV|RPV|SMV|IMV|SV)$/i;
/** The organs a figure names for where it is, no structure of the picture's subject. */
const ORGAN = /^(esophagus|spleen|stomach|liver|kidneys?|colon|bowel|intestine)$/i;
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
  /** the artery the picture shows beside a scale key that names it (svg root `data-artery`, group.ts readArtery; handout.ts passes it only for a scale key): the sentence ends saying
   *  it keeps its own red */
  artery?: ArteryShown | null;
  /** the organ the slide's probe is on, when it is not the liver (the slide's own term: `scene.terms`): the stiffness slides of the spleen say the spleen */
  organ?: string | null;
  /** the slide's camera frames a part of the body (isCloseShot of `scene.shot`): the sentence says so */
  close?: boolean;
  /** the lobule under the trichrome stain (the slide's `scene.stained`): the legend says the stain, never a scale */
  stain?: boolean;
}
export interface Legend { title: string; sentence: string }

/** The legend of a figure: its title and its one sentence. */
export function legendOf(i: LegendIn): Legend {
  // (a catheter slide is captioned by its named shot, though the figure is drawn in the body view: hvpg Fig. 2)
  const named = i.shot && SHOT[i.shot] && (!i.view || i.view === 'body') ? SHOT[i.shot]! : null;
  let v = named ?? (i.view ? VIEW[i.view] : null) ?? (i.shot ? SHOT[i.shot] : null) ?? VIEW.body!;
  const k = i.key, lens = i.lens ?? '';
  // (a body view whose names carry nothing of the portal system is a close view of other structures, the hepatic veins and the heart: the legend says what is shown, not the whole abdomen)
  const subject = i.names.filter((n) => !ORGAN.test(n));
  if (v === VIEW.body && subject.length >= 2 && !i.names.some((n) => PORTAL_SYSTEM.test(n))) {
    // (the title names the structures the figure labels; the sentence says how it is seen, never the same names again: audit item 9, 14 Dec 2026)
    const shown = subject.slice(0, 3), cap = (t: string): string => t[0]!.toUpperCase() + t.slice(1);
    v = { title: cap(list(shown)), seen: 'Shown close up' };
  }
  // (the stent's slides frame the stent in the liver, and any other close shot of the body a part of it: the sentence says the view that is drawn, audit item 28, 14 Dec 2026)
  else if (v === VIEW.body && i.tool === 'stent') v = { title: 'TIPS stent', seen: 'In the liver, seen close up from the front' };
  // (a close view says the portal veins only where the figure names one: first-tap Fig. 4)
  else if (v === VIEW.body && i.close) {
    const portal = !i.names.length || i.names.some((n) => PORTAL_SYSTEM.test(n));
    v = { title: v.title, seen: `A close view${portal ? ' of the portal veins' : ''}, seen from the front` };
  }
  // (a slide that measures stiffness draws the probe and its shear wave: the legend says that, not the portal veins in the abdomen; audit item 6d, 14 Dec 2026)
  if (v === VIEW.body && i.tool === 'fibroscan')
    v = { title: 'Transient elastography', seen: `The FibroScan probe over the ${i.organ === 'spleen' ? 'spleen' : 'liver'} and the shear wave it sends in, seen from the front` };
  // (the stain is no pressure scale: lobule Fig. 4, ncph Fig. 10)
  if (i.stain && v === VIEW.lobule) {
    const gloss = i.names.filter((n) => GLOSS[n]).map((n) => `${n} is the ${GLOSS[n]}`);
    return { title: `${v.title}, trichrome stain`, sentence: `${[v.seen, 'the collagen is blue and the hepatocytes pink', gloss.length ? list(gloss) : ''].filter(Boolean).join('; ')}.` };
  }
  // (a lens that colours by categories, not a measure ("system", "origin"), has no measure for the title to name: the sentence says what its colours are)
  const measure = k && !k.swatches ? k.name.toLowerCase().replace(/, not ammonia$/, '') : '';
  const title = measure ? `${v.title}, ${measure}` : v.title;
  let colour = '';
  if (k) {
    if (lens === 'origin' && k.swatches) {
      colour = 'each vein keeps the color of its source';
    } else if (lens === 'firstpass' && k.swatches) {
      colour = `vessels colored by ${COLOUR.firstpass}: ${list(k.swatches.map((s) => ABBR[s.label] ?? plainName(s.label)))}`;
    } else if (k.swatches) {
      colour = `vessels colored by ${COLOUR[lens] ?? k.name.toLowerCase()}: ${list(k.swatches.map((s) => plainName(s.label)))}`;
    } else {
      // (a clause the title already says in the same words is not said again)
      const by = COLOUR[lens] ?? k.name.toLowerCase();
      colour = by === measure ? '' : `vessels colored by ${by.startsWith(`${measure}, `) ? by.slice(measure.length + 2) : by}`;
    }
  }
  // (an abbreviation the figure's names carry is said in full once)
  const gloss = i.names.filter((n) => GLOSS[n]).map((n) => `${n} is the ${GLOSS[n]}`);
  const own = i.artery && (!k || k.scale) ? `the ${ARTERY_NAME[i.artery].toLowerCase()} keeps its own red` : '';
  const sentence = [v.seen, colour, gloss.length ? list(gloss) : '', own].filter(Boolean).join('; ');
  return { title, sentence: `${sentence}.` };
}
