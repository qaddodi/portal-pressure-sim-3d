// A figure group's panels cut to what they draw, as one (design lead's ruling, 15 Dec 2026, "Page": air inside a figure box counts as waste; one shared stage). A single figure is cut to
// its own drawing and names (notes-wrap.ts trimEmpty, and wrap.ts inkCrop as it is drawn); the panels of a group (a timeline's moments, a slider's stops, a button's states, a procedure's
// steps) are drawn one at a time on the same room and share one stage and one scale, so each is read alone and all are cut to the box that holds every panel's drawing and names: the panels
// stay level and at one scale, and the group's box loses the paper none of them draws on (hvpg Fig. 7, the EUS gradient: four panels, the top third and both sides of each blank paper).
// Pure, on the panels' markup: handout.ts groupHTML cuts them before it shapes the grid, so the group's shape, its caption and its outline all read the cut panels.
import { cutAttrs, extentOf, unionExtent, type SvgFacts } from '../notes-wrap.ts';
import { parseInkAttr, parseWrapAttr } from './wrap.ts';

const OPEN = /^<svg\b[^>]*>/;
/** An attribute of a panel's own svg element (its opening tag), or null. */
const attrOf = (open: string, k: string): string | null => new RegExp(`\\s${k}="([^"]*)"`).exec(open)?.[1] ?? null;

/** A panel's facts read from its markup (notes-wrap.ts svgFacts reads the same from an element), or null where it carries no outline or view. */
export function panelFacts(svg: string): SvgFacts | null {
  const open = OPEN.exec(svg)?.[0] ?? '';
  const r = parseWrapAttr(attrOf(open, 'data-wrap')), vb = /^(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)$/.exec(attrOf(open, 'viewBox') ?? '');
  if (!r || !vb) return null;
  const names = [...svg.matchAll(/\sdata-name="([^"]*)"/g)].map((m) => m[1]!.split(' ').map(Number)).filter((b) => b.length >= 4 && b[2]! > 0).map((b) => [b[0]!, b[2]!] as [number, number]);
  const ys = [...svg.matchAll(/<text\b[^>]*?\sy="(-?[\d.]+)"/g)].map((m) => Number(m[1])).filter(Number.isFinite);
  return { vb: vb.slice(1).map(Number) as SvgFacts['vb'], r, l: parseWrapAttr(attrOf(open, 'data-wrap-l')), ink: parseInkAttr(attrOf(open, 'data-ink')), names, ys };
}

/** A panel's opening tag with `k` set to `v` (added where it has none). */
function setAttr(open: string, k: string, v: string): string {
  const re = new RegExp(`(\\s${k}=")[^"]*(")`);
  return re.test(open) ? open.replace(re, `$1${v}$2`) : open.replace(/^<svg\b/, `<svg ${k}="${v}"`);
}

/** The panels of one group cut to the box that holds every panel's drawing and names (notes-wrap.ts extentOf, unionExtent, cutAttrs), each panel's view, size and outline together.
 *  The panels come back as they came when any has no outline (a plate of tissue to its frame, a panel never drawn) or the panels do not share one stage, or nothing would be cut. */
export function cropGroup(panels: readonly string[]): string[] {
  const facts = panels.map(panelFacts);
  if (panels.length < 2 || facts.some((f) => !f || f.vb.join(' ') !== facts[0]!.vb.join(' ') || f.r.length !== facts[0]!.r.length)) return [...panels];
  if (panels.some((p) => /^<svg\b[^>]*\sdata-plate=/.test(p))) return [...panels];
  const all = unionExtent(facts.map((f) => extentOf(f!)));
  return panels.map((p, i) => {
    const cut = cutAttrs(facts[i]!, all);
    return cut ? withAttrs(p, cut) : p;
  });
}

/** A figure's markup with its cut attributes (notes-wrap.ts cutAttrs) set on its own svg element: its view and outline always, its width and height where it carries them. */
export function withAttrs(svg: string, cut: Readonly<Record<string, string | null>>): string {
  const open = OPEN.exec(svg)?.[0];
  if (!open) return svg;
  let o = open;
  for (const [k, v] of Object.entries(cut)) if (v != null && (k === 'viewBox' || k.startsWith('data-') || attrOf(open, k) != null)) o = setAttr(o, k, v);
  return o + svg.slice(open.length);
}
