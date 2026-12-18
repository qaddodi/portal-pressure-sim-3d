// A timeline's two figures that look alike (14 Dec 2026, critic round 7: Budd-Chiari "Anticoagulation first" printed two huge figures of 24.0 and 23.9 mmHg that no one can tell apart, and so did the
// meal slides). When day 0 and the days done differ by no more than a person could see, the notes print ONE figure, the days done, and say in its legend that almost nothing changed.
// The judgement is of the pictures themselves (the colours of the drawn figure, read at a small size) and of the numbers its names print; the thresholds were set on the pairs the notes print
// (the anticoagulation, the meal, a breath and a scar-free month all sit under them; a stent, a clot and an ascites sit far over).
import type { FigureAsk } from './blocks.ts';
import { figKey } from './group.ts';
import { sameAs } from './states.ts';
import { settingOf } from './setting.ts';
import { slideOfKey } from './protocol.ts';
import { lcFirst } from '../../../engine/hales/portal/lc-first.js';
import { copiedOf } from '../../../decks/hp/copied-of.ts';

/** The mean colour distance (of 441) under which two pictures look alike, over the whole small picture. */
export const MEAN_MAX = 3;
/** The share of the small picture whose colour moved by more than `MOVED`, under which two pictures look alike. */
export const SHARE_MAX = 0.01;
/** A colour distance (of 441) a person sees as a change of the picture. */
export const MOVED = 40;
/** A number the names print that moved by this much or more says the pair is no alike, whatever the colours. */
export const NUMBER_MOVE = 1;

export interface PictureStats { mean: number; share: number }

/** The numbers a figure's names print (its aria label carries them, "Portal vein 24.0"), in order. */
export function numbersOf(svg: string): number[] {
  const label = /\saria-label="([^"]*)"/.exec(svg.slice(0, 2000))?.[1] ?? '';
  return [...label.matchAll(/(?<![\w.])-?\d+(?:\.\d+)?(?![\w.])/g)].map((m) => Number(m[0]));
}

/** Whether two figures look alike: their pictures' colours and the numbers on their names. Pure: the stats come from `pictureStats`. */
export function lookAlike(stats: PictureStats | null, a: string, b: string): boolean {
  if (!stats || stats.mean >= MEAN_MAX || stats.share >= SHARE_MAX) return false;
  const x = numbersOf(a), y = numbersOf(b);
  if (x.length !== y.length) return false;
  return x.every((v, i) => Math.abs(v - y[i]!) < NUMBER_MOVE);
}

/** Whether the chart of a slide's timeline draws the ascites (a flow-time chart with an ascites line): the figure beside it never says "looks the same" then. The two pictures of the body can be alike
 *  to the eye while the chart under them runs 5.0 L to 0.2 L (choose-treatment, the DIPS, 14 Dec 2026: "the drawing looks the same" over a chart of the ascites resolving). */
export const chartsAscites = (deckId: string, slideId: string): boolean => {
  const lines = (copiedOf(deckId)?.slides.find((x) => x.id === slideId)?.tool as { lines?: unknown } | undefined)?.lines;
  return Array.isArray(lines) && lines.includes('asc');
};

/** A SAAG map of a question slide that names no case: the plane with its axes and no point (first-tap p2, audit item 6b: the printed figure was an empty map, and a map of the answer would
 *  give it away). It prints nothing; the later slides, each with its fluid's point, carry the map. */
export const emptyMap = (tool: { kind?: unknown; of?: unknown; own?: unknown } | null | undefined, asks: boolean): boolean =>
  asks && tool?.kind === 'saag' && !tool.of && !tool.own;

const lower = (s: string): string => lcFirst(s);
/** What the legend says of a pair that looks alike: "The drawing looks the same from diagnosis to 2 months later." The words of the two panels' own captions. */
export function noteOf(start: string, end: string): string {
  // (the panels' own words, never "day 0": a talk timed in minutes has none, and a start such as "Two years on" is a time of its own)
  const what = start.replace(/^Day 0:?\s*/, '').trim();
  return `The drawing looks the same from ${what ? lower(what) : 'the start'} to ${lower(end.trim())}.`;
}

const attrText = (t: string): string => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const unattr = (t: string): string => t.replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
/** The figure marked with the note its legend will say (`noteOfSvg`), and the captions of the buttons it stands for (`foldedOf`): a group names its panel, not a button it does not print. */
export function withNote(svg: string, note: string, folded: readonly string[] = []): string {
  return svg.replace(/^<svg /, `<svg data-note="${attrText(note)}"${folded.length ? ` data-folded="${attrText(folded.join('|'))}"` : ''} `);
}
/** The captions of the buttons a printed figure stands for, beside its own. */
export function foldedOf(svg: string): string[] {
  const v = /\sdata-folded="([^"]*)"/.exec(svg.slice(0, 600))?.[1] ?? '';
  return v ? unattr(v).split('|') : [];
}
/** What a group's legend says of a panel that stands for buttons that look alike and print no panel: "Panel a also stands for partial embolization, which looks the same." */
export function panelNote(letter: string, folded: readonly string[]): string {
  const ws = folded.map((l) => lower(l.trim())).filter(Boolean);
  return ws.length ? `Panel ${letter} also stands for ${ws.length > 1 ? `${ws.slice(0, -1).join(', ')} and ${ws.at(-1)}` : ws[0]}, which look${ws.length > 1 ? '' : 's'} the same.` : '';
}
export function noteOfSvg(svg: string): string {
  const v = /\sdata-note="([^"]*)"/.exec(svg.slice(0, 400))?.[1] ?? '';
  return v.replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
}

/** The pair a day 0 ask has with the days done: the index of the other ask of its block when the block is exactly the two, else -1. */
export function partnerOf(asks: readonly Pick<FigureAsk, 'block' | 'of' | 'at'>[], i: number): number {
  const a = asks[i]!;
  if (a.at.k !== 'rest' || a.at.rest !== 'start') return -1;
  const own = asks.flatMap((x, k) => (x.of === a.of ? [k] : []));
  if (own.length !== 2) return -1;
  return asks.findIndex((x) => x.block === figKey(a.of, 2));
}

const decode = (svg: string): Promise<ImageData | null> => new Promise((ok) => {
  const m = /href="(data:image\/[a-z]+;base64,[^"]+)"/.exec(svg);
  if (!m) { ok(null); return; }
  const img = new Image();
  img.onload = () => {
    const c = Object.assign(document.createElement('canvas'), { width: 96, height: 93 }), g = c.getContext('2d', { willReadFrequently: true });
    if (!g) { ok(null); return; }
    g.drawImage(img, 0, 0, 96, 93);
    ok(g.getImageData(0, 0, 96, 93));
  };
  img.onerror = () => { ok(null); };
  img.src = m[1]!;
});

/** How far two figures' pictures are from each other, or null where either cannot be read. */
export async function pictureStats(a: string, b: string): Promise<PictureStats | null> {
  const [p, q] = await Promise.all([decode(a), decode(b)]);
  if (!p || !q) return null;
  let sum = 0, moved = 0;
  const n = p.width * p.height;
  for (let i = 0; i < n; i++) {
    const d = Math.hypot(p.data[i * 4]! - q.data[i * 4]!, p.data[i * 4 + 1]! - q.data[i * 4 + 1]!, p.data[i * 4 + 2]! - q.data[i * 4 + 2]!);
    sum += d;
    if (d > MOVED) moved++;
  }
  return { mean: sum / n, share: moved / n };
}

/** What a walk hands over for ask `i` once drawn: the figure itself, or, for a day 0 whose picture looks like its days done, the mark of that figure (states.ts `sameAs`, which the page never prints
 *  twice) after the days done were handed over again with the note the legend says. `kept` holds the figures of the walk's timeline pairs by ask; `took` hands a figure over. */
export async function foldAlike(
  asks: readonly Pick<FigureAsk, 'block' | 'of' | 'at' | 'label'>[], i: number, svg: string | null, kept: Map<number, string>, took: (i: number, svg: string | null) => void, apart = false,
): Promise<string | null> {
  if (apart) return svg;
  const j = partnerOf(asks, i);
  const end = j >= 0 ? kept.get(j) : undefined;
  if (!svg || !end || !svg.startsWith('<svg') || !end.startsWith('<svg')) return svg;
  if (!lookAlike(await pictureStats(svg, end), svg, end)) return svg;
  took(j, withNote(end, noteOf(asks[i]!.label ?? '', asks[j]!.label ?? '')));
  return sameAs(asks[j]!.block, true);
}

/** What the legend says of compare buttons whose pictures look alike: "The drawing looks the same for quiet breathing and deep breathing." The words of the panels' own captions. */
export function noteAmong(labels: readonly string[]): string {
  const ws = labels.map((l) => lower(l.trim())).filter(Boolean);
  return `The drawing looks the same ${ws.length > 1 ? `for ${ws.slice(0, -1).join(', ')} and ${ws.at(-1)}` : 'whichever button is pressed'}.`;
}

/** What a walk hands over for compare button `i`: its figure, or, where it looks like a button of its slide already kept, the mark of that one (states.ts `sameAs`) and the kept figure
 *  again with the note its legend says (Day Fig. 7, 17 Dec). `kept` holds the walk's button figures by ask; `folded` the captions each stands for. */
export async function foldButtons(
  asks: readonly Pick<FigureAsk, 'block' | 'of' | 'button' | 'label'>[], i: number, svg: string | null, kept: Map<number, string>, folded: Map<number, string[]>,
  took: (i: number, svg: string | null) => void,
  stats: (a: string, b: string) => Promise<PictureStats | null> = pictureStats,
): Promise<string | null> {
  const a = asks[i]!;
  if (!a.button || !svg || !svg.startsWith('<svg') || svg.startsWith('<svg data-same')) return svg;
  for (const [j, earlier] of kept) {
    if (asks[j]!.of !== a.of || !alikeNamed(await stats(earlier, svg), earlier, svg)) continue;
    const said = [...(folded.get(j) ?? [asks[j]!.label ?? '']), a.label ?? ''];
    folded.set(j, said);
    const carried = noteOfSvg(earlier) ? earlier.replace(/^<svg data-note="[^"]*"(?: data-folded="[^"]*")? /, '<svg ') : earlier;
    const next = withNote(carried, noteAmong(said), said.slice(1));
    kept.set(j, next);
    took(j, next);
    return sameAs(asks[j]!.block, !!a.button.own);
  }
  kept.set(i, svg);
  return svg;
}

/** What a walk hands over for slider stop `i`: its figure, or the mark of a stop already kept that it looks like (colours and names), that one noted with the words of the stops it stands for.
 *  A slider whose stops draw one picture prints it once (Congestion Fig. 8). `kept`: the walk's stop figures by ask; `folded`: the words of the stops each stands for. */
export async function foldSliders(
  asks: readonly Pick<FigureAsk, 'block' | 'of' | 'at'>[], i: number, svg: string | null, kept: Map<number, string>, folded: Map<number, string[]>,
  took: (i: number, svg: string | null) => void,
  stats: (a: string, b: string) => Promise<PictureStats | null> = pictureStats,
): Promise<string | null> {
  const a = asks[i]!;
  if (a.at.k !== 'slider' || !svg || !svg.startsWith('<svg') || svg.startsWith('<svg data-same')) return svg;
  const say = (v: string): string => settingOf(v)?.value ?? '';
  for (const [j, earlier] of kept) {
    if (asks[j]!.of !== a.of || !alikeNamed(await stats(earlier, svg), earlier, svg, stopNumbers)) continue;
    const said = [...(folded.get(j) ?? [say(earlier)]), say(svg)].filter(Boolean);
    folded.set(j, said);
    const carried = noteOfSvg(earlier) ? earlier.replace(/^<svg data-note="[^"]*"(?: data-folded="[^"]*")? /, '<svg ') : earlier;
    const next = withNote(carried, noteAmong(said), said.slice(1));
    kept.set(j, next);
    took(j, next);
    return sameAs(asks[j]!.block);
  }
  kept.set(i, svg);
  return svg;
}

/** The asks whose figures a walk keeps for `foldAlike`: those of a block that has a timeline rest. */
export const keepsFor = (asks: readonly Pick<FigureAsk, 'of' | 'at'>[]): Set<string> => new Set(asks.filter((x) => x.at.k === 'rest').map((x) => x.of));

/** How many of the figures kept before a block's own one it is compared with (blocks.ts LOOK_BACK: one printed more pages ago is told again, a reader cannot look back that far). */
export const REPEAT_BACK = 4;

/** The numbers a figure's names print: its aria label after the slide's own words ("When is the portal pressure too high?: Portal vein 19.4 ..."), where a number of the title is no name. */
export function nameNumbers(svg: string): number[] {
  const label = /\saria-label="([^"]*)"/.exec(svg.slice(0, 2000))?.[1] ?? '';
  const at = label.indexOf(': ');
  return [...(at >= 0 ? label.slice(at + 2) : label).matchAll(/(?<![\w.])-?\d+(?:\.\d+)?(?![\w.])/g)].map((m) => Number(m[0]));
}

/** The numbers a slider figure's names print: what follows its label's last colon (the label opens with the stop's own words, whose fraction 1⁄4 is no name). */
export function stopNumbers(svg: string): number[] {
  const label = /\saria-label="([^"]*)"/.exec(svg.slice(0, 2000))?.[1] ?? '';
  return [...label.slice(label.lastIndexOf(': ') + 1).matchAll(/(?<![\w.])-?\d+(?:\.\d+)?(?![\w.])/g)].map((m) => Number(m[0]));
}

/** Whether two buttons' pictures look alike (the colours) and their names print the same numbers; the numbers are those after the slide's words, which carry the button's own ("4 weeks on"). */
export function alikeNamed(stats: PictureStats | null, a: string, b: string, numbers: (svg: string) => number[] = nameNumbers): boolean {
  if (!stats || stats.mean >= MEAN_MAX || stats.share >= SHARE_MAX) return false;
  const x = numbers(a), y = numbers(b);
  return x.length === y.length && x.every((v, i) => Math.abs(v - y[i]!) < NUMBER_MOVE);
}

/** Whether `later` only repeats `earlier`: the picture looks the same (the colours, as for a timeline's pair) and every number its names print is a name of `earlier` too (it adds nothing
 *  to say). 17 Dec review, kind I: Circulation printed the one picture of the portal bed twice, a page apart, the second with fewer names. Pure: the stats come from `pictureStats`. */
export function repeatsOf(stats: PictureStats | null, earlier: string, later: string): boolean {
  if (!stats || stats.mean >= MEAN_MAX || stats.share >= SHARE_MAX) return false;
  const had = nameNumbers(earlier);
  return nameNumbers(later).every((v) => had.some((u) => Math.abs(u - v) < 0.05));
}

/** The ask is the one figure of its block, at the slide's end: no timeline, button, view, step or slider among the block's figures (those are told by their own rules and always print). */
export const isSingle = (asks: readonly Pick<FigureAsk, 'of' | 'at' | 'button' | 'label'>[], i: number): boolean => {
  const a = asks[i]!;
  return a.at.k === 'end' && !a.button && !a.label && asks.filter((x) => x.of === a.of).length === 1;
};

/** What a walk hands over for the single figure of ask `i` once drawn: the figure, or the mark of an earlier block's figure it only repeats (states.ts `sameAs`: the notes then print no picture
 *  for this block and number the rest on). `recent` holds the single figures kept so far, in order; a repeated one is not added. */
export async function foldRepeat(
  asks: readonly Pick<FigureAsk, 'block' | 'of' | 'at' | 'button' | 'label'>[], i: number, svg: string | null, recent: { block: string; svg: string }[],
): Promise<string | null> {
  if (!svg || !svg.startsWith('<svg') || svg.startsWith('<svg data-same') || !isSingle(asks, i)) return svg;
  for (const r of recent.slice(-REPEAT_BACK)) {
    if (repeatsOf(await pictureStats(r.svg, svg), r.svg, svg)) return sameAs(r.block);
  }
  recent.push({ block: asks[i]!.block, svg });
  return svg;
}

/** The figures of a walk without the scope pictures that only repeat an earlier slide's (17 Dec review, kind I: variceal-bleed printed the endoscopy circle five times, Figs. 2, 4, 7, 11 and 13,
 *  each drawn from the same scene). `order` is the talk's slides in order, so the first of a run keeps its place; a scope picture that looks like one already kept (the colours, as `repeatsOf`
 *  judges) is dropped, its slide's words standing. Other figures and the abdomen's pictures are left as they were. `stats` is injected for the tests. */
export async function foldInstruments(
  order: readonly string[], figures: ReadonlyMap<string, string>, stats: (a: string, b: string) => Promise<PictureStats | null> = pictureStats,
): Promise<Map<string, string>> {
  const out = new Map(figures), kept: string[] = [], rank = (k: string): number => { const i = order.indexOf(slideOfKey(k)); return i < 0 ? order.length : i; };
  const scopes = [...figures.keys()].filter((k) => k.startsWith('scope:')).sort((a, b) => rank(a) - rank(b));
  for (const k of scopes) {
    const svg = figures.get(k)!;
    let same = false;
    for (const e of kept) if (repeatsOf(await stats(e, svg), e, svg)) { same = true; break; }
    if (same) out.delete(k); else kept.push(svg);
  }
  return out;
}
