// A copied deck as the deck the 3D app plays (the schema of src/decks/schema.ts): words as copied, the slide's own camera, view and lens from the plan,
// the data card (tiles) from the slide's fields, and `numbers: 'states'`, so every number a slide prints comes from that slide's own state in the engine.
// Nothing here is typed per slide; a slide that asks for something the 3D figure cannot do yet keeps its words and its shot and is listed by hooks.ts.
import { setCopied } from './copied-of.ts';
import { ownKeys } from '../../ui/deck/kit/card-tiles.js';
import { TERM_STATIONS } from '../../scene/labels/stations.ts';
import { eqToneOf, eqToneOfClass } from '../eq-tone.ts';
import { CATHS, COMMS, type CathState, type Comm, type Deck, type EqPart, type Slide, type SlideScene, type SlideTiles, type TableSpec } from '../schema.ts';
import { planSlide } from './plan.ts';
import { frameReach, HOLD_REACH } from '../../scene/camera/slide-time.ts';
import { controlsOf } from '../controls.ts';
import { playsLapse } from './lapse.ts';
import { instrumentOf } from '../../ui/talk/slide-instrument.generated.js';
import type { CopiedDeck, CopiedSlide } from './types.ts';
import { aheadUntil } from '../../ui/deck/step-words.ts';

const OPEN = /<(mi|mo|mn|msub|mfrac|mrow)\b([^>]*)>/y;

/** The index just past the `</tag>` that closes the `<tag>` opened before `from` (same-name tags nest). */
function closeOf(html: string, tag: string, from: number): number {
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'g');
  re.lastIndex = from;
  let depth = 1;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    depth += m[1] ? -1 : 1;
    if (!depth) return m.index;
  }
  throw new Error(`equation "${html}" has an unclosed <${tag}>`);
}

/** The equation (HTML-ish strings: `<mi>`, `<mn>`, `<msub><mi>P</mi><mtext>portal vein</mtext></msub>`, `<mfrac><mrow>..</mrow><mrow>..</mrow></mfrac>`) as the card's parts.
 *  Every tag the equations use is kept: a fraction dropped to its two halves read "1/R = 1/R_liver + 1/R_coll" as "R = R_liver + R_coll". */
export function eqParts(html: string): EqPart[] {
  const out: EqPart[] = [];
  let i = 0;
  while (i < html.length) {
    OPEN.lastIndex = i;
    const m = OPEN.exec(html);
    if (!m) { i++; continue; }
    const [open, tag, attrs] = m as unknown as [string, string, string];
    const end = closeOf(html, tag, i + open.length);
    const inner = html.slice(i + open.length, end);
    i = end + tag.length + 3;
    const cls = /class="([^"]*)"/.exec(attrs)?.[1] ?? '';
    // (the authored class is only the fallback: a term that names a station wears that station's colour, eq-tone.ts)
    const authored = eqToneOfClass(cls);
    if (tag === 'mrow') { out.push(...eqParts(inner)); continue; }
    if (tag === 'mfrac') {
      const halves = [...inner.matchAll(/<mrow>/g)].length === 2 ? inner.split(/<\/mrow>\s*<mrow>/).map((h) => h.replace(/^\s*<mrow>|<\/mrow>\s*$/g, '')) : [];
      if (halves.length !== 2) throw new Error(`equation fraction "${open}${inner}" is not two <mrow>`);
      const num = eqParts(halves[0]!), den = eqParts(halves[1]!);
      const flat = (ps: EqPart[]) => ps.map((p) => (p.sub ? `${p.text} ${p.sub}` : p.text)).join(' ');
      out.push({ tag: 'mfrac', text: `${flat(num)} / ${flat(den)}`, num, den, ...(authored ? { tone: authored } : {}) });
    } else if (tag === 'msub') {
      const base = /<mi>(.*?)<\/mi>/.exec(inner)?.[1], sub = /<mtext>(.*?)<\/mtext>/.exec(inner)?.[1];
      if (!base || !sub) throw new Error(`equation part "${open}${inner}" is not <mi> and <mtext>`);
      const tone = eqToneOf(base, sub, cls);
      out.push({ tag: 'mi', text: base, sub, ...(tone ? { tone } : {}) });
    } else {
      const tone = tag === 'mi' ? eqToneOf(inner, undefined, cls) : eqToneOfClass(cls);
      out.push({ tag: tag as 'mi' | 'mo' | 'mn', text: inner, ...(tone ? { tone } : {}) });
    }
  }
  if (!out.length) throw new Error(`equation "${html}" has no parts`);
  return out;
}

/** The words of the slide that point at a figure part, keeping only those the 3D labels can place (the others have a hook, hooks.ts missingTerms). */
const knownTerms = (t: CopiedSlide['terms']): Record<string, string> | undefined => {
  if (!t || Array.isArray(t)) return undefined;
  const out = Object.fromEntries(Object.entries(t).filter(([, term]) => term in TERM_STATIONS));
  return Object.keys(out).length ? out : undefined;
};

/** The summary table (`visual: 'table'`: cols, of, vs, asc, rowHead, foot, note, calm, focusRow, wave, waveMax, numbers) as the table card's spec. */
export function tableOf(s: CopiedSlide): TableSpec | undefined {
  if (s.visual !== 'table' || !Array.isArray(s.of)) return undefined;
  const pick = ['cols', 'of', 'vs', 'asc', 'rowHead', 'foot', 'note', 'calm', 'focusRow', 'wave', 'waveMax', 'window', 'numbers'] as const;
  return Object.fromEntries(pick.filter((k) => s[k] != null).map((k) => [k, s[k]])) as unknown as TableSpec;
}

const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined);
/** A `cite` is a string or a list of them (one line each); the card prints them joined. */
const citeOf = (v: unknown): string | undefined => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').join(' · ') || undefined : str(v));

/** A `sides` list: the two guidelines' names and words, as the card sets them. */
const sidesOf = (v: unknown): { who: string; text: string }[] | undefined => {
  if (!Array.isArray(v)) return undefined;
  const two = v.filter((x): x is { who: string; text: string } => !!x && typeof x.who === 'string' && !!x.who.trim() && typeof x.text === 'string' && !!x.text.trim()).map((x) => ({ who: x.who, text: x.text }));
  return two.length ? two : undefined;
};
const strList = (v: unknown): string[] | undefined => (Array.isArray(v) && v.length && v.every((x) => typeof x === 'string') ? (v as string[]) : undefined);

/** The figure's views after the slide's own, one per Next (slide-beats.js beatView: each beat builds on the one before, and changes only the figure). */
function beatScenes(deckId: string, s: CopiedSlide, i: number): SlideScene[] | undefined {
  if (!Array.isArray(s.beats) || !s.beats.length || s.visual) return undefined;
  let v: CopiedSlide = s;
  return (s.beats as Record<string, unknown>[]).map((b) => {
    v = { ...v, ...b } as CopiedSlide;
    const sc = planSlide(deckId, v, i).scene;
    return { ...sc, terms: sc.terms.filter((t) => t in TERM_STATIONS) };
  });
}

export function slideOf(deckId: string, s: CopiedSlide, i: number, prevCath: CathState | undefined): Slide {
  const plan = planSlide(deckId, s, i);
  const cath = (CATHS as readonly string[]).includes(s.cath ?? '') ? (s.cath as CathState) : s.cathKeep ? prevCath : undefined;
  const tiles: SlideTiles | undefined = s.data === 'tiles' && s.tiles?.length
    ? { deck: deckId, slide: s.id, keys: s.tiles, key: s.key ?? [], delta: s.delta ?? null, own: { wide: ownKeys(s, false), phone: ownKeys(s, true) },
      ...(typeof s.hvpgResp === 'string' && s.hvpgResp ? { resp: s.hvpgResp } : s.hvpgResp === true ? { resp: true as const } : {}) } : undefined;
  const eq = s.eq ? eqParts(s.eq[0]!) : undefined;
  const terms = knownTerms(s.terms);
  const scene = { ...plan.scene, terms: plan.scene.terms.filter((t) => t in TERM_STATIONS) };
  const table = tableOf(s);
  const controls = controlsOf(s);
  const tool = s.tool && typeof (s.tool as { kind?: unknown }).kind === 'string' ? { kind: (s.tool as { kind: string }).kind } : undefined;
  const lp = s.lapse as { from?: string; to?: string } | null | undefined;
  const lapse = lp && typeof s.days === 'number' && s.days > 0 ? { days: s.days, ...(lp.from ? { from: lp.from } : {}), ...(lp.to ? { to: lp.to } : {}), plays: playsLapse(s, i) } : undefined;
  const sides = sidesOf(s.sides), causes = strList(s.causes), beats = beatScenes(deckId, s, i);
  return {
    id: s.id, kicker: s.kicker ?? '', title: s.title ?? '', line: s.line ?? '', notes: s.notes ?? '',
    ...(s.vignette ? { vignette: s.vignette } : {}),
    ...(s.sex ? { sex: s.sex } : {}),
    ...((s as { cardLater?: unknown }).cardLater === true ? { cardLater: true as const } : {}),
    ...(aheadUntil(s) !== null ? { lineAhead: str(s.lineAhead), aheadUntil: aheadUntil(s)! } : {}),
    ...(str(s.question) && !s.vignette && !s.preset && !s.procedure ? { question: str(s.question) } : {}),
    ...(str(s.caseQ) ? { caseQ: str(s.caseQ) } : {}),
    ...(str(s.caveat) ? { caveat: str(s.caveat) } : {}),
    ...(citeOf(s.cite) ? { cite: citeOf(s.cite) } : {}),
    ...(s.visual ? { visual: s.visual } : {}),
    ...(table ? { table } : {}),
    ...(controls ? { controls } : {}),
    ...(tool ? { tool } : {}),
    ...(lapse ? { lapse } : {}),
    ...(terms ? { terms } : {}),
    ...(s.terms && (Array.isArray(s.terms) ? s.terms.length : Object.keys(s.terms).length) ? { lineTerms: s.terms as Record<string, string> | string[] } : {}),
    ...(strList(s.key) ? { lineKey: strList(s.key) } : {}),
    ...(strList((s as { bold?: unknown }).bold) ? { lineBold: strList((s as { bold?: unknown }).bold) } : {}),
    ...(eq ? { eq } : {}),
    ...(s.eq?.[1] ? { eqLegend: s.eq[1] } : {}),
    ...(str(s.site) ? { site: str(s.site) } : {}),
    ...(str(s.also) ? { also: str(s.also) } : {}),
    ...(s.split ? { split: s.split } : {}),
    ...(s.scores ? { scores: s.scores } : {}),
    ...(s.interact ? { interact: s.interact } : {}),
    ...(s.rail ? { rail: s.rail === 'all' ? 'all' as const : true as const } : {}),
    ...(sides ? { sides } : {}),
    ...(s.pill === false ? { pill: false as const } : {}),
    ...(causes ? { causes } : {}),
    ...(str(s.causesHead) ? { causesHead: str(s.causesHead) } : {}),
    ...(beats ? { beats } : {}),
    ...(Array.isArray(s.ask) && s.ask[0] ? { ask: s.ask } : {}),
    ...(cath ? { cath } : {}),
    ...(cath && COMMS.includes(s.comm as Comm) ? { comm: s.comm as Comm } : {}),
    ...(tiles ? { tiles } : {}),
    ...(s.ruler && typeof s.hvpgResp === 'string' && s.hvpgResp
      ? { ruler: { ...s.ruler, from: s.hvpgResp, rule: s.hvpgRule ?? 'primary' } } : {}),
    scene,
  };
}

export { copiedOf } from './copied-of.ts';

/** Every slide through slide-instrument.js, as the presenter does on load: a time-lapse slide naming no instrument gets the flow-time chart of its two tiles, a procedure slide its event graph. */
const withInstruments = (c: CopiedDeck): CopiedDeck => ({ ...c, slides: c.slides.map((s) => (instrumentOf(s) ?? s) as CopiedSlide) });

/**
 * A body view whose frame is within a tenth of a screen of the view before it (HOLD_REACH) keeps that view's frame, and adds its own stations to the ones held in it (camera audit D5, 3 Dec):
 * 17 slide changes moved the camera under 0.1 screen in a full 800 ms (Doppler 4 to 5, MASLD 6 to 7 ...), a twitch where the subject had not changed. Done on the deck, in order, so Next,
 * Back and a jump land on the same picture. A view in the lobule, the sinusoid or the Circuit breaks the run.
 */
export function holdNearFrames(slides: Slide[]): Slide[] {
  let prev: SlideScene | null = null;
  const near = (sc: SlideScene): SlideScene => {
    if (sc.view !== 'body') { prev = null; return sc; }
    // (a turned view (a depth turn) is never held onto a face-on one, nor the other way: the turn is the slide's subject)
    // (nor a phone's torso frame onto a whole-figure one: its mark's organ would stand under a card, 5 Dec nightly, Landmark trials 13 and Tips complete 2)
    const sameTorso = !!prev && !prev.shot.halfNarrow === !sc.shot.halfNarrow;
    if (prev && sc.shot !== prev.shot && sc.shot.yaw === prev.shot.yaw && sc.shot.pitch === prev.shot.pitch && sameTorso && frameReach(prev.shot, sc.shot) < HOLD_REACH) {
      const keep = [...(prev.shot.keep ?? [])];
      for (const k of sc.shot.keep ?? []) if (!keep.some((q) => q[0] === k[0] && q[1] === k[1])) keep.push(k);
      const held: SlideScene = { ...sc, shot: { ...prev.shot, ...(keep.length ? { keep } : {}) } };
      prev = held;
      return held;
    }
    prev = sc;
    return sc;
  };
  return slides.map((s) => {
    if (!s.scene) { prev = null; return s; }
    const scene = near(s.scene);
    const beats = s.beats?.map(near);
    return scene === s.scene && (!beats || beats.every((b, i) => b === s.beats![i])) ? s : { ...s, scene, ...(beats ? { beats } : {}) };
  });
}

export function toDeck(c0: CopiedDeck): Deck {
  const c = withInstruments(c0);
  setCopied(c);
  let cath: CathState | undefined;
  const slides = holdNearFrames(c.slides.map((s, i) => { const x = slideOf(c.id, s, i, cath); if (x.cath) cath = x.cath; else if (!s.cathKeep) cath = undefined; return x; }));
  return {
    id: c.id, title: c.title, level: c.level, minutes: c.minutes, summary: c.summary, objectives: c.objectives, head: c.head,
    ...(c.sections ? { sections: c.sections } : {}),
    slides, checks: c.checks, numbers: 'states',
  };
}
