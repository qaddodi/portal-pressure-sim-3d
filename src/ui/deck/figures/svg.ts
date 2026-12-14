// A slide's figure for the Lecture notes as one SVG: the figure drawn by the app (the only raster, a JPEG) with the app's own names laid over it as real text, their halo, leaders and
// rings as SVG lines and shapes (recs.md section 4, choice 5). Real text stays sharp at any zoom and is found by a search in the PDF. Pure: the items are the capture's reading of the
// label layer (ui/capture/capture-dom.ts readLayers), in the page's CSS px; node tests every kind (tests/notes-figures.test.ts).
import { figureItems, type Box, type Item, type Paint } from '../../shell/figure-image.ts';
import type { NameBox } from './grow.ts';
import { wrapAttr } from './wrap.ts';
import { settingLine, type Setting } from './slider-stops.ts';
import { paperWhole } from '../../text/tokens.ts';

const esc = (t: unknown): string => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
const n = (v: number): string => String(Math.round(v * 10) / 10);

/** A CSS font shorthand as the capture writes it (`style weight size family`): its parts, or null when it is not in that form. */
export function fontParts(font: string): { style: string; weight: string; size: number; family: string } | null {
  const m = /^\s*(\S+)\s+(\S+)\s+([\d.]+)px\s+(.+?)\s*$/.exec(font);
  return m ? { style: m[1]!, weight: m[2]!, size: Number(m[3]), family: m[4]! } : null;
}

const alphaAttr = (a: number): string => (a < 0.999 ? ` opacity="${n(a)}"` : '');

/** One item as SVG, moved so the stage's corner is the origin. Gradients are added to `defs`. */
function itemSvg(i: Item, at: { x: number; y: number }, defs: string[]): string {
  const op = alphaAttr(i.alpha);
  if (i.k === 'text') {
    const f = fontParts(i.font);
    const font = f ? `font-style="${esc(f.style)}" font-weight="${esc(f.weight)}" font-size="${n(f.size)}" font-family="${esc(f.family)}"` : `style="font: ${esc(i.font)}"`;
    const x = i.x - at.x, y = i.y - at.y;
    // (a halo is a stroke of the look's halo colour laid under the letters: the labels' own -webkit-text-stroke with paint-order: stroke fill)
    const halo = i.halo && i.haloW > 0 ? ` stroke="${esc(i.halo)}" stroke-width="${n(i.haloW)}" stroke-linejoin="round" paint-order="stroke"` : '';
    const sp = i.spacing ? ` letter-spacing="${n(i.spacing)}"` : '';
    const rot = i.rot ? ` transform="rotate(${n((i.rot * 180) / Math.PI)} ${n(x + i.w / 2)} ${n(y)})"` : '';
    return `<text x="${n(x)}" y="${n(y)}" dominant-baseline="central" ${font} fill="${esc(i.fill)}"${halo}${sp}${rot}${op}>${esc(i.text)}</text>`;
  }
  if (i.k === 'line') {
    return `<line x1="${n(i.x1 - at.x)}" y1="${n(i.y1 - at.y)}" x2="${n(i.x2 - at.x)}" y2="${n(i.y2 - at.y)}" stroke="${esc(i.color)}" stroke-width="${n(i.w)}" stroke-linecap="round"${op}/>`;
  }
  if (i.k === 'path') {
    const [a, b, c, d, e, f] = i.m;
    const stroke = i.stroke && i.sw > 0 ? ` stroke="${esc(i.stroke)}" stroke-width="${n(i.sw)}" stroke-linejoin="${esc(i.join)}" stroke-linecap="${esc(i.cap)}"` : '';
    const paint = `fill="${esc(i.fill ?? 'none')}"${stroke}`;
    return `<path d="${esc(i.d)}" transform="translate(${n(-at.x)} ${n(-at.y)}) matrix(${[a, b, c, d, e, f].map((v) => +v.toFixed(4)).join(' ')})" ${paint}${op}/>`;
  }
  const fill = paintAttr(i.fill, defs);
  const border = i.bw > 0 && i.bc ? ` stroke="${esc(i.bc)}" stroke-width="${n(i.bw)}"` : '';
  return `<rect x="${n(i.x - at.x)}" y="${n(i.y - at.y)}" width="${n(i.w)}" height="${n(i.h)}"${i.r > 0 ? ` rx="${n(i.r)}"` : ''} fill="${fill}"${border}${op}/>`;
}

/** A box's paint: a colour as it is, a gradient as a linearGradient in `defs` (CSS angle: 0 up, 90 right). */
function paintAttr(p: Paint | null, defs: string[]): string {
  if (!p) return 'none';
  if (typeof p === 'string') return esc(p);
  const id = `g${defs.length}`, rad = (p.angle * Math.PI) / 180, dx = Math.sin(rad) / 2, dy = -Math.cos(rad) / 2;
  defs.push(`<linearGradient id="${id}" x1="${n(0.5 - dx)}" y1="${n(0.5 - dy)}" x2="${n(0.5 + dx)}" y2="${n(0.5 + dy)}">${
    p.stops.map(([at, c]) => `<stop offset="${n(Math.max(0, Math.min(1, at)))}" stop-color="${esc(c)}"/>`).join('')}</linearGradient>`);
  return `url(#${id})`;
}

export interface FigureIn {
  /** the stage where the picture was read, page CSS px: its size is the paper box */
  stage: Box;
  /** the figure as drawn, a data URL (image/jpeg) */
  picture: string;
  /** the label layer's items (capture-dom.ts readLayers) */
  items: Item[];
  /** words for a screen reader: what the figure shows */
  label: string;
  /** the wrap design (wrap.ts): the figure's own alpha as a small PNG (data URL, white with the alpha in its alpha channel) that melts the picture's edge into the paper, with no box, and the
   *  outline the notes' lines follow; `id` is unique among the figures of one page (a mask is found by its id in the whole document).
   *  `mask` is '' when the cut is already baked into the picture's pixels (in-app.ts paperPicture): the picture then wears none. */
  wrap?: { id: string; mask: string; rows: readonly number[]; left?: readonly number[]; plate?: boolean };
  /** what is wrong with the figure as it prints (wrap.ts groundFaults), kept on it as `data-faults` so a proof run can list every figure that bleeds or prints black */
  faults?: readonly string[];
  /** a figure taken along a slide's slider (slider-stops.ts): the slider's name, this figure's value and the key reading there, kept on the SVG as data attributes for the page that captions it */
  setting?: Setting;
  /** where a name may not stand: the picture's strong ink as a coarse grid (wrap.ts inkAttr), read by the notes when they grow the names */
  ink?: string;
}

/** A plate's corner (a picture that fills its frame: wrap.ts isPlate), as a share of its shorter side: about 2.5 mm on a plate's figure, the app's card corner at print size. */
export const PLATE_R = 0.022;

/** The names on a figure, each kept whole: texts that touch (a name, its value and its unit) and the chip grounds under them, as groups of item indices with the group's box and its smallest
 *  letters, moved so the stage's corner is the origin. A turned text and a line, path or ground that touches no text stay out of every group. On paper each group is grown toward a print size
 *  (grow.ts): the two outside reviews, 13 Dec, found the names printed at 2.5 to 3.9 pt. */
export function nameGroups(items: readonly Item[], at: { x: number; y: number }): { of: number[]; box: NameBox }[] {
  const boxes = items.map((i) => {
    if (i.k === 'text' && !i.rot) {
      const f = fontParts(i.font)?.size ?? 12, h = f * 1.25;
      return { x: i.x - at.x, y: i.y - at.y - h / 2, w: Math.max(1, i.w), h, f };
    }
    return i.k === 'box' ? { x: i.x - at.x, y: i.y - at.y, w: i.w, h: i.h, f: 0 } : null;
  });
  const up = items.map((_, i) => i), root = (i: number): number => (up[i] === i ? i : (up[i] = root(up[i]!)));
  const touch = (a: NonNullable<(typeof boxes)[number]>, b: typeof a): boolean => {
    // (words within half an em are one name: the app sets a name and its value as two texts a few pixels apart)
    const pad = a.f && b.f ? 0.5 * Math.min(a.f, b.f) : 0;
    return a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
  };
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      if (a && b && (a.f || b.f) && touch(a, b)) up[root(i)] = root(j);
    }
  }
  const by = new Map<number, number[]>();
  boxes.forEach((b, i) => { if (b) by.set(root(i), [...(by.get(root(i)) ?? []), i]); });
  return [...by.values()].filter((of) => of.some((i) => boxes[i]!.f > 0)).map((of) => {
    const bs = of.map((i) => boxes[i]!), x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y));
    const w = Math.max(...bs.map((b) => b.x + b.w)) - x, h = Math.max(...bs.map((b) => b.y + b.h)) - y;
    return { of, box: { x, y, w, h, f: Math.min(...bs.filter((b) => b.f > 0).map((b) => b.f)) } };
  });
}

/** The words of one line set as one text: the capture reads each word where the screen's font put it, and on paper the PDF's font is narrower, so "11.2 mmHg  above  healthy" printed
 *  with gaps between its words (Sites Figs. 4, 8, 12 and 14, 14 Dec). Consecutive words of one look (font, ink, halo, alpha), upright and unspaced, on one line and a space apart, become one
 *  text at the first word's place, set by the page's own font with its own spaces. A value in another size or weight stays a text of its own (grow.ts stackOf reads where it begins). */
export function wordRuns(items: readonly Item[]): Item[] {
  const out: Item[] = [];
  for (const it of items) {
    const prev = out.at(-1);
    if (prev && prev.k === 'text' && it.k === 'text' && !prev.rot && !it.rot && !prev.spacing && !it.spacing && prev.font === it.font && prev.fill === it.fill
      && prev.halo === it.halo && prev.haloW === it.haloW && prev.alpha === it.alpha && Math.abs(prev.y - it.y) < 0.5
      // (words, never letters: an organ's caption is set letter by letter ("STOMACH"), and joined it read "S T O M A C H", which the caption then named "S t o m a c h" (Sites Fig. 4, 14 Dec))
      && !/^\p{L}$/u.test(prev.text.trim()) && !/^\p{L}$/u.test(it.text.trim())) {
      const size = fontParts(it.font)?.size ?? 12, gap = it.x - (prev.x + prev.w);
      if (gap > -0.5 && gap < 0.6 * size) { out[out.length - 1] = { ...prev, text: `${prev.text} ${it.text}`, w: it.x + it.w - prev.x }; continue; }
    }
    out.push(it);
  }
  return out;
}

/** A name's pressure printed whole when it is read at one place (a vessel's pressure, its change above healthy), as the charts beside it print it; a gradient (HVPG, PPG, a drop across a
 *  segment, across a stent) keeps its decimal (owner, 14 Dec 2026: "Whole numbers for stations"; Sites Fig. 1 printed 9.5, 8.3, 5.9 and 3.5 beside a chart of 10, 8, 6 and 3). */
export function stationsWhole(name: readonly Item[]): Item[] {
  const said = name.map((i) => (i.k === 'text' ? i.text : '')).join(' ');
  if (!/\bmmHg\b/.test(said) || /\b(?:HVPG|PPG|PSG|EUS|gradient|drop|across)\b/i.test(said)) return [...name];
  // (the words after a shortened number on its line close up by the width it lost, as a share of its letters, so no gap opens where the decimals were)
  const out = name.map((i) => ({ ...i }));
  for (const i of out) {
    if (i.k !== 'text' || !/\d\.\d/.test(i.text)) continue;
    const was = i.text, now = paperWhole(was), lost = i.w * (1 - [...now].length / [...was].length);
    i.text = now;
    i.w -= lost;
    for (const j of out) if (j !== i && j.k === 'text' && Math.abs(j.y - i.y) < 0.5 && j.x > i.x) j.x -= lost;
  }
  return out;
}

/** A name's change line that says nothing at the precision it prints: "Right hepatic vein 0.0 mmHg drop", "+0 vs healthy" (The portal circulation Fig. 5, 14 Dec, review item 22).
 *  A line that reads a change (a drop, above or below healthy, since, vs) and whose every number is zero is left off; the name above it stays. A pressure of 0 is a reading, and stays. */
export function noZeroChange(name: readonly Item[]): Item[] {
  const lines = new Map<number, Item[]>();
  for (const i of name) if (i.k === 'text') {
    const at = [...lines.keys()].find((y) => Math.abs(y - i.y) < 0.5) ?? i.y;
    lines.set(at, [...(lines.get(at) ?? []), i]);
  }
  const off = new Set<Item>();
  for (const line of lines.values()) {
    const said = line.map((i) => (i.k === 'text' ? i.text : '')).join(' ');
    const nums = said.match(/\d+(?:\.\d+)?/g) ?? [];
    if (nums.length && nums.every((x) => Number(x) === 0) && /\b(?:drop|above|below|vs|since|change|rise|fall|healthy)\b/i.test(said)) for (const i of line) off.add(i);
  }
  return name.filter((i) => !off.has(i));
}

/** The app's reversed-flow mark (scene/labels: "⟲" after a vessel's reading) said in words on paper. Printed alone the glyph read as an interface icon (Collaterals and varices Fig. 5,
 *  under the left gastric vein, review item 23), and paper has no hover to name it. The words take the look of the name's own reading (its change line, else its value), in the mark's place. */
export const REVERSED_WORDS = 'flow reversed';
export function reversedInWords(name: readonly Item[]): Item[] {
  const texts = name.filter((i): i is Extract<Item, { k: 'text' }> => i.k === 'text');
  const words = texts.filter((t) => /\d/.test(t.text)).at(-1) ?? texts.find((t) => t.text.trim() !== '\u27f2');
  return name.map((i) => {
    if (i.k !== 'text' || i.text.trim() !== '\u27f2') return i;
    const font = words?.font ?? i.font, size = fontParts(font)?.size ?? 12;
    return { ...i, text: REVERSED_WORDS, font, fill: words?.fill ?? i.fill, w: 0.52 * size * REVERSED_WORDS.length };
  });
}

/** A name's anchor dot (a small round ground) that no printed name points from: no leader ends at it and no name stands beside it. The name it marked was left out (faded, off the stage),
 *  and the dot printed alone on the drawing (Sites Fig. 1, a black dot right of marker 4, review item 6). Such dots are left out; every other item is kept, in order. */
export function lostDots(items: readonly Item[]): Item[] {
  const dot = (i: Item): i is Extract<Item, { k: 'box' }> => i.k === 'box' && i.w > 0 && i.w <= 12 && Math.abs(i.w - i.h) < 1 && i.r >= i.w / 2 - 0.5;
  const lines = items.filter((i): i is Extract<Item, { k: 'line' }> => i.k === 'line');
  const texts = items.filter((i): i is Extract<Item, { k: 'text' }> => i.k === 'text' && !!i.text.trim());
  const held = (d: Extract<Item, { k: 'box' }>): boolean => {
    const cx = d.x + d.w / 2, cy = d.y + d.h / 2, near = Math.max(d.w, 4);
    if (lines.some((l) => Math.hypot(l.x1 - cx, l.y1 - cy) <= near || Math.hypot(l.x2 - cx, l.y2 - cy) <= near)) return true;
    return texts.some((t) => {
      const em = fontParts(t.font)?.size ?? 12;
      return cx > t.x - 1.5 * em && cx < t.x + t.w + 1.5 * em && Math.abs(cy - t.y) < 1.5 * em;
    });
  };
  return items.filter((i) => !dot(i) || held(i));
}

/** The figure as one SVG of the stage's size: the picture under, the settled names on the stage over it (figure-image.ts figureItems: faded and off-stage ones are left out). */
export function figureSvg(f: FigureIn): string {
  const defs: string[] = [];
  const items = lostDots(figureItems(f.items, f.stage)), groups = nameGroups(items, f.stage), named = new Set(groups.flatMap((g) => g.of));
  // (lines, paths and lone grounds first, in order, so a leader runs under its name; then each name whole, as a group that the notes can grow on paper)
  const body = items.map((i, k) => (named.has(k) ? '' : itemSvg(i, f.stage, defs))).join('') + groups.map((g) => `<g data-name="${[g.box.x, g.box.y, g.box.w, g.box.h, g.box.f].map(n).join(' ')}">`
    + `${wordRuns(reversedInWords(noZeroChange(stationsWhole(g.of.map((k) => items[k]!))))).map((i) => itemSvg(i, f.stage, defs)).join('')}</g>`).join('');
  const w = n(f.stage.w), h = n(f.stage.h);
  // (the wrap design: only the picture is masked, so the names over it stay real text; a mask laid on the whole figure would make a PDF of its names a picture)
  const wid = f.wrap ? `fm-${f.wrap.id.replace(/[^\w-]/g, '')}` : '';
  // (a plate, a picture that fills its frame, is clipped to the app's rounded corner instead: whole, sharp, never faded)
  const plate = !!f.wrap?.plate;
  if (f.wrap && plate) {
    defs.push(`<clipPath id="${wid}"><rect x="0" y="0" width="${w}" height="${h}" rx="${n(PLATE_R * Math.min(f.stage.w, f.stage.h))}"/></clipPath>`);
  } else if (f.wrap?.mask) {
    defs.push(`<mask id="${wid}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" style="mask-type: alpha">`
      + `<image href="${esc(f.wrap.mask)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"/></mask>`);
  }
  const wrapAt = (f.wrap ? ` data-wrap="${wrapAttr(f.wrap.rows)}"${f.wrap.left ? ` data-wrap-l="${wrapAttr(f.wrap.left)}"` : ''}${plate ? ' data-plate=""' : ''}` : '')
    + (f.faults?.length ? ` data-faults="${esc(f.faults.join('; '))}"` : '') + (f.ink ? ` data-ink="${esc(f.ink)}"` : '');
  const wears = !f.wrap || (!plate && !f.wrap.mask) ? '' : plate ? ` clip-path="url(#${wid})"` : ` mask="url(#${wid})"`;
  const picture = `<image href="${esc(f.picture)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"${wears}/>`;
  const g = f.setting;
  const reads = g?.reading ? ` data-reading="${esc(g.reading.name)}" data-reading-value="${esc(g.reading.value)}"` : '';
  const settingAt = g ? ` data-setting="${esc(g.name)}" data-setting-value="${esc(g.value)}"${reads}` : '';
  const said = esc(g ? `${settingLine(g)}. ${f.label}` : f.label);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${said}"${wrapAt}${settingAt}>`
    + `${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${picture}${body}</svg>`;
}

/** The names a figure carries, for its screen reader words: each settled text on the stage once, in order. */
export function figureWords(items: Item[], stage: Box): string {
  const seen = new Set<string>();
  for (const i of figureItems(items, stage)) if (i.k === 'text') seen.add(i.text.trim());
  return [...seen].join(', ');
}
