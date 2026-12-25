// The figures' names laid on paper, on the printed SVG itself (owner's rules, 13 Dec 2026, for every figure of every talk and custom deck): crowded edge names in a column beside the drawing,
// before the notes are laid out (the column widens the figure, and the words wrap its new outline); then, once each figure's printed width is known, every name set on the one type scale, slid off
// the vessel strokes and kept out of the faded edge, its leader redrawn to where it now stands. The numbers are all grow.ts (pure, tested in node); this file only reads and writes the SVG.
import {
  GROW_MAX, NAME_AIR, NAME_PT, PLATE_AIR, PRINT_GUESSES_MM, aboutTransform, inkCost, MARK_MM, MARK_PT, LINE_PITCH, VALUE_WEIGHT, UNIT_WEIGHT, emOf,
  typeSet, inkSums, nameAir, columnK, edgeColumns, evenName, fadeInset, growTransform, linkLeaders, parseName, placeFit, strayNames,
  widenRows, type Ink, type Laid, type Link, type NameBox, type NameIn, type Pt
} from './grow.ts';
import { FEATHER, GRID_W, SEAM, parseInkAttr, parseWrapAttr, wrapAttr } from './wrap.ts';
import { noZeroChange } from './svg.ts';
import type { Item } from '../../shell/figure-image.ts';
import {
  kids, tag, num, r1, hasCls, viewBoxOf, picOf, turned, hasTurned, anchorOf, nameEls, textsOf, stackFor, setStacked, boxAttr, shift, pathPlace,
  marksOf, markBoxes, leadPaint, make, inBand, FAR_LEAD_LEN, LEAD_MIN_MM, HALO_MM, LEAD_HALO, LEAD_OPACITY, PT_MM, FLOOR_PT, namePtOf,
  quietOf, nameWords, organCaption, dotsAt, marksWith, mentions, structureOf, nameInk, solid, DOT_R
} from './names-marks.ts';
import { MARK_AIR, MARK_SHARE, NO_CUT, PANEL_LETTER_MM, WIDTH_SLACK, cutRoom, roomOf, type Cut } from './names-rules.ts';
import { clearNames } from './names-clear.ts';
export {
  DENSE_WIDE_CAPTION_PT, DENSE_WIDE_NAME_PT, FLOOR_PT, QUIET_PT, markBoxes, marksOf, mentions, nameWords, organCaption, viewBoxOf
} from './names-marks.ts';
export * from './names-rules.ts';

/**
 * Crowded edge columns (grow.ts edgeColumns), before the notes are laid out: the names move to their column (a long one in two lines), their straight leaders give way to elbow leaders, the
 * view widens to hold the column and the figure's outline (`data-wrap`, `data-wrap-l`) takes in the column and the picture's new place. A figure with no crowded edge is left as it is.
 */
export function columnNames(svg: Element): void {
  const vb = viewBoxOf(svg), groups = nameEls(svg);
  if (!vb || vb.x !== 0 || vb.y !== 0 || groups.some((g) => g.getAttribute('data-col') != null)) return;
  const pic = picOf(svg, vb), boxes = groups.map((g) => parseName(g.getAttribute('data-name')));
  // (a name of turned text stays by its part: a column sets texts by their own x and y, which a turn is about)
  const ok = boxes.flatMap((b, i) => (b && !hasTurned(groups[i]!) ? [{ b, g: groups[i]! }] : []));
  if (ok.length < 3) return;
  const names: NameIn[] = ok.map(({ b, g }) => ({ box: b, two: stackFor(g, b), anchor: anchorOf(g) }));
  const { dots, leads } = marksOf(svg);
  const links = linkLeaders(names.map((n) => n.box), dots, leads.map((l) => l.ends), pic.w, names.map((n) => n.anchor), true);
  for (const l of links) names[l.name]!.led = true;
  // (the names no clear ground holds, judged at the size the figure is guessed to print, may join a column the figure has, a leader to where each stood)
  const faded = svg.getAttribute('data-plate') == null && svg.getAttribute('data-whole') == null && svg.getAttribute('data-wrap') != null;
  const where = { ink: parseInkAttr(svg.getAttribute('data-ink')), inset: faded ? fadeInset(pic, SEAM, GRID_W, FEATHER) : svg.getAttribute('data-plate') != null ? PLATE_AIR * pic.w : 0 };
  // (judged at the largest and at a smaller size the figure may print at: a smaller print gives the names less ground)
  const stray = [...new Set(PRINT_GUESSES_MM.flatMap((mm) => strayNames(names, pic, mm / pic.w, where)))].sort((a, b) => a - b);
  // (a column is for the parts in its own band: a name whose part lies far from both sides stays by its part, where layNames stands it on the nearest ground; owner's audit, 14 Dec 2026,
  // "Central vein 2.7 above healthy sits by the portal triad, 60 mm from the central vein")
  // (its leader runs to the point its label names; a name with neither a leader nor such a point has nothing to point at, and stays by its part)
  const strays = stray.flatMap((i): Link[] => {
    const own = links.find((l) => l.name === i), a = names[i]!.anchor;
    return own ? [own] : a ? [{ name: i, dot: { ...a }, lead: -1, at: 0 }] : [];
  }).filter((l) => inBand(l.dot.x, pic.w));
  const cols = edgeColumns(names, links, pic, GROW_MAX, strays);
  if (!cols.names.length) return;
  const gone = new Set<Element>(), paths: Element[] = [], spans: [number, number, number, number][] = [];
  for (const c of cols.names) {
    const g = ok[c.name]!.g, n = names[c.name]!;
    let at = n.box;
    if (c.two && n.two) { setStacked(g, n.two, c.side === 'l' ? 'r' : 'l'); at = n.two.box; }
    shift(g, c.box.x - at.x, c.box.y - at.y);
    g.setAttribute('data-name', boxAttr(c.box));
    g.setAttribute('data-col', `${c.side} ${r1(c.about.x)} ${r1(c.about.y)}`);
    const old = c.lead >= 0 ? leads[c.lead]!.el : null, paint = old ? leadPaint(old) : { color: nameInk(g), w: r1(FAR_LEAD.w * pic.w), op: FAR_LEAD.op };
    if (old) gone.add(old);
    // (a name that had no leader of its own marks where it stood with a small dot, as the app marks a leader's vessel end)
    if (!old) paths.push(make(svg, 'circle', { cx: r1(c.path[0].x), cy: r1(c.path[0].y), r: r1(DOT_R * pic.w), fill: paint.color, opacity: '0.85' }));
    // (a leader that runs far, or that stands in for a name's own place, is marked: layNames makes it visible all the way at its printed width)
    const far = !old || c.path.slice(1).reduce((a, p, k) => a + Math.hypot(p.x - c.path[k]!.x, p.y - c.path[k]!.y), 0) >= FAR_LEAD_LEN * pic.w;
    paths.push(make(svg, 'path', { d: `M${c.path.map((p) => `${r1(p.x)} ${r1(p.y)}`).join(' L')}`, fill: 'none', stroke: paint.color, 'stroke-width': paint.w,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: paint.op, ...(far ? { 'data-far': '' } : {}) }));
    // (what the column takes beside the picture, at the most its names grow: the words lay their lines clear of it)
    const xs = [...c.path.map((p) => p.x), c.side === 'l' ? c.about.x - c.box.w * GROW_MAX : c.about.x + c.box.w * GROW_MAX];
    const hh = (c.box.h * GROW_MAX) / 2, ys = [c.about.y - hh, c.about.y + hh, c.path[0].y];
    spans.push([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]);
  }
  // (the elbow leaders run over the picture and under every name, where the straight ones were)
  const im = kids(svg).find((e) => tag(e) === 'image');
  svg.replaceChildren(...kids(svg).flatMap((e) => (gone.has(e) ? [] : e === im ? [e, ...paths] : [e])));
  const { l, r } = cols.ext, W = pic.w + l + r;
  svg.setAttribute('viewBox', `${r1(-l)} 0 ${r1(W)} ${r1(vb.h)}`);
  if (svg.getAttribute('width') != null) svg.setAttribute('width', r1(W));
  for (const [attr, fromRight] of [['data-wrap', false], ['data-wrap-l', true]] as const) {
    const rows = parseWrapAttr(svg.getAttribute(attr));
    if (rows) svg.setAttribute(attr, wrapAttr(widenRows(rows, pic, cols.ext, spans, fromRight)));
  }
}

/**
 * A name with no structure and no number in it: every word is the unit or the tail of a reading ("mmHg above healthy", "healthy"), its name and number having been cut off where the screen wrapped or
 * clipped the label. A label that names nothing is worse than none (owner's audit, 14 Dec 2026: an orphan "mmHg above healthy" under Fig. 20), so it is left off the page.
 */
export function orphan(g: Element): boolean {
  const words = kids(g).filter((t) => tag(t) === 'text').flatMap((t) => (t.textContent ?? '').trim().split(/\s+/)).filter(Boolean);
  // (lower case as a reading's tail is: a label "Healthy" that names a reference is not one)
  return words.length > 0 && words.every((w) => /^(mmHg|above|vs\.?|healthy)$/.test(w));
}

/**
 * Every name of a figure set at one size (grow.ts evenName): the value and unit the app sets larger than the words come down to the words' size, the value in bold, the words keep their
 * line, and the name's box is its new one. Before the columns and the wrap are made, so they are judged on the names as printed. A name already at one size is left as it is.
 */
export function evenNames(svg: Element): void {
  for (const g of nameEls(svg)) {
    if (orphan(g)) { svg.replaceChildren(...kids(svg).filter((e) => e !== g)); continue; }
    const b = parseName(g.getAttribute('data-name'));
    if (!b || g.getAttribute('data-even') != null || hasTurned(g) || !kids(g).every((t) => tag(t) === 'text' && num(t, 'font-size') > 0)) continue;
    const e = evenName(b, textsOf(g));
    if (!e) continue;
    const y = num(kids(g).reduce((a, t) => (num(t, 'x') < num(a, 'x') ? t : a), kids(g)[0]!), 'y');
    for (const t of kids(g)) {
      const x0 = num(t, 'x'), s0 = num(t, 'font-size'), sw = t.getAttribute('stroke-width');
      t.setAttribute('x', r1(e.at.get(x0) ?? x0));
      t.setAttribute('y', r1(y));
      t.setAttribute('font-size', r1(e.size));
      // (a halo is a share of the letters' size)
      if (sw != null && s0 > 0) t.setAttribute('stroke-width', r1((Number(sw) * e.size) / s0));
      if (e.val != null && x0 >= e.val - 0.01) { t.setAttribute('data-val', ''); t.setAttribute('font-weight', '700'); }
    }
    g.setAttribute('data-name', boxAttr(e.box));
    g.setAttribute('data-even', '');
  }
}

/** A name's words with no reading (a structure, "Arteriole"), lower case, or null where it carries a number. Each text is drawn twice (halo, then fill). */
function wordsOnly(g: Element): string | null {
  const texts = kids(g).filter((t) => tag(t) === 'text').flatMap((t) => (t.textContent ?? '').trim().split(/\s+/)).filter(Boolean);
  if (!texts.length || texts.some((w) => /\d/.test(w))) return null;
  const half = texts.length / 2, drawnTwice = Number.isInteger(half) && texts.slice(0, half).join(' ') === texts.slice(half).join(' ');
  return (drawnTwice ? texts.slice(0, half) : texts).join(' ').toLowerCase();
}

/**
 * The panels of a figure group name a structure once (owner's rule: no repeated words): a name with no reading that the first panel already carries is left off the panels after it, with its
 * dot and its leader. Their readings stay: "Sinusoids 9.4" is a different number in each panel. Leaves the later panels room for the names that differ.
 */
export function dropRepeats(svgs: readonly Element[]): void {
  const first = svgs[0];
  if (!first || svgs.length < 2) return;
  // (only where the panel shows the same view: the structure stands where the first panel has it. A panel of another view (lobule Fig. 19: the classic lobule, the acinus, the portal
  // lobule) names its own structures, though the words are the same: design lead's N6, 15 Dec 2026, "b and c have no names at all")
  const seen = nameEls(first).flatMap((g) => { const w = wordsOnly(g), at = placeOf(first, g); return w && at ? [{ w, at }] : []; });
  for (const svg of svgs.slice(1)) dropNames(svg, (g) => {
    const w = wordsOnly(g), at = placeOf(svg, g);
    return !!w && !!at && seen.some((o) => o.w === w && Math.hypot(o.at.x - at.x, o.at.y - at.y) <= SAME_VIEW);
  });
}
/** How near, as a share of its panel, a structure stands to where the first panel has it for the two panels to show the same view. */
export const SAME_VIEW = 0.03;
/** Where a name's structure stands in its panel, as shares of the panel's width and height: the point it names, or its own middle. */
function placeOf(svg: Element, g: Element): Pt | null {
  const vb = viewBoxOf(svg), a = anchorOf(g), b = parseName(g.getAttribute('data-name'));
  const p = a ?? (b ? { x: b.x + b.w / 2, y: b.y + b.h / 2 } : null);
  return vb && p && vb.w > 0 && vb.h > 0 ? { x: (p.x - vb.x) / vb.w, y: (p.y - vb.y) / vb.h } : null;
}

/** A name that reads no rise ("Right atrium 0.0 mmHg above healthy"): clutter on a figure where the part is normal (critic, 14 Dec 2026). Only a rise over healthy: an absolute 0.0 is kept. */
export function zeroRise(g: Element): boolean {
  const said = kids(g).filter((t) => tag(t) === 'text').map((t) => (t.textContent ?? '').trim()).join(' ');
  return /(^|\s)[-\u2212]?0\.0(\s|$)/.test(said) && /(above|vs\.?)\s+healthy/.test(said);
}

/**
 * Each name's change reading that is zero as printed, left off with the name kept (svg.ts noZeroChange, the same rule on the figure as it was saved): a figure saved before that rule read the
 * app's row (the number larger than its "mmHg drop") as two lines and printed "Right hepatic vein 0 mmHg drop" (prehepatic gradients Fig. 2 at 6b1eeecc4; Circulation Fig. 5, design lead 15 Dec).
 */
export function zeroReadings(svg: Element): void {
  for (const g of nameEls(svg)) {
    const texts = kids(g).filter((t) => tag(t) === 'text' && !turned(t));
    const items: Item[] = texts.map((t) => ({ k: 'text', text: t.textContent ?? '', x: num(t, 'x'), y: num(t, 'y'), w: 0,
      font: `normal ${t.getAttribute('font-weight') ?? '400'} ${num(t, 'font-size') || 12}px x`, fill: '', halo: t.getAttribute('stroke') ?? '',
      haloW: Number(t.getAttribute('stroke-width') ?? 0), spacing: 0, rot: 0, alpha: 1 }));
    const keep = new Set(noZeroChange(items));
    if (keep.size < items.length) g.replaceChildren(...kids(g).filter((e) => { const k = texts.indexOf(e); return k < 0 || keep.has(items[k]!); }));
  }
}

/** Leaves the names `gone` says off a figure, each with its dot and its leader. */
function dropNames(svg: Element, gone: (g: Element) => boolean): void {
  const gs = nameEls(svg), vb = viewBoxOf(svg), repeats = gs.filter(gone);
  if (!repeats.length || !vb) return;
  const boxes = gs.map((g) => parseName(g.getAttribute('data-name')));
  let out = new Set<Element>(repeats);
  if (!boxes.some((b) => !b)) {
    const { dots, leads } = marksOf(svg);
    out = marksWith(svg, gs, linkLeaders(boxes as NameBox[], dots, leads.map((l) => l.ends), vb.w, gs.map(anchorOf)), leads, out);
  }
  svg.replaceChildren(...kids(svg).filter((e) => !out.has(e)));
}

/**
 * A reading that names no part: its words are only numbers, units and the words of a change ("+763% vs healthy", "11.6 mmHg above healthy"), its name having been faded, clipped or left off
 * the stage where the screen set it. It would stand alone, or under another name's caption, and read as that name's (Collaterals and varices Fig. 5, "RIGHT ATRIUM +763% vs healthy": a reading
 * must stand with its own vessel's name, owner's audit 14 Dec 2026, item 24), so it is left off with its dot and its leader, as an orphan is. A name with any other word is a real name.
 */
export function nameless(g: Element): boolean {
  const words = nameWords(g).split(/\s+/).filter(Boolean);
  const rest = words.filter((w) => !/\d/.test(w) && !/^(mmHg|mL\/min|L\/min|mL\/day|L|above|below|vs\.?|healthy|higher|lower|than|from|since|drop|rise|rises|fall|up|down|change|%|flow)$/i.test(w));
  return words.length > 0 && !rest.length && words.some((w) => /^(above|below|vs\.?|healthy|higher|lower|than|since|drop|rise|fall|change)$/i.test(w));
}

/** One text of an organ's caption: capitals only, set letter by letter ("S", "T", ...) or letter-spaced ("STOMACH"). A short capitals word with no spacing is a station ("SVC", "HV"), never one. */
function captionText(t: Element): boolean {
  const said = (t.textContent ?? '').trim();
  return tag(t) === 'text' && /^[A-Z][A-Z ]*$/.test(said) && (said.length === 1 || num(t, 'letter-spacing') > 0);
}

/**
 * An organ's caption is its own name and takes no reading line (item 24): where the app's texts of a caption and of another name stand close enough to be grouped as one name (svg.ts
 * nameGroups joins texts within half an em), they are split into two names, each with its own box (the letters' and the words' widths judged from their characters, scaled to the group's
 * own width). The caption stays an organ caption for the placement and the drop rules, and the rest is a name of its own: with its structure's name it stands, without one it is nameless.
 */
export function splitCaptions(svg: Element): void {
  const out: Element[] = [];
  let split = false;
  for (const e of kids(svg)) {
    out.push(e);
    const b = tag(e) === 'g' ? parseName(e.getAttribute('data-name')) : null;
    if (!b || e.getAttribute('data-name') == null) continue;
    const texts = kids(e).filter((t) => tag(t) === 'text' && num(t, 'font-size') > 0), cap = texts.filter(captionText), rest = texts.filter((t) => !captionText(t));
    if (!cap.length || !rest.length || texts.length !== kids(e).length) continue;
    const wide = (t: Element): number => (t.textContent ?? '').trim().length * (0.58 * num(t, 'font-size') + Math.max(0, num(t, 'letter-spacing')));
    const right = Math.max(...texts.map((t) => num(t, 'x') + wide(t))), fit = Math.min(1.4, Math.max(0.6, b.w / Math.max(1, right - b.x)));
    const boxOf = (ts: Element[]): NameBox => {
      const x = Math.min(...ts.map((t) => num(t, 'x'))), f = Math.min(...ts.map((t) => num(t, 'font-size')));
      const y0 = Math.min(...ts.map((t) => num(t, 'y') - 0.625 * num(t, 'font-size'))), y1 = Math.max(...ts.map((t) => num(t, 'y') + 0.625 * num(t, 'font-size')));
      const x1 = Math.max(...ts.map((t) => num(t, 'x') + wide(t) * fit));
      return { x, y: y0, w: Math.max(1, Math.min(x1, b.x + b.w) - x), h: y1 - y0, f };
    };
    const caption = make(svg, 'g', { 'data-name': boxAttr(boxOf(cap)), ...(quietOf(e) ? { 'data-rank': 'quiet' } : {}) });
    const boxRest = boxOf(rest);
    caption.append(...cap);
    e.replaceChildren(...rest);
    e.setAttribute('data-name', boxAttr(boxRest));
    out.push(caption);
    split = true;
  }
  if (split) svg.replaceChildren(...out);
}

/** Every figure under `root` (each `.fig-pic`'s svg) through evenNames, then columnNames. */
/**
 * The notes print every name where the app set it, on the one printed type scale (printType, clearNames), with the app's own leaders, and stack none in a column
 * (design lead, 14 Dec 2026). The render at 39805c89f showed the
 * Lobule's names still moved to a column with no leader to what they name (Lobule Figs 4a and 7, Sites Fig 8), though their captions now carry an anchor: until a moved name is shown,
 * on a real captured figure, to take a leader to its anchor in the same step, nothing moves. Collisions are better than leaders that point at the wrong structure.
 */
export const PRINT_STAY = true;

export function columnAll(root: Element, stay = false): void {
  const panels = kids(root).filter((k) => hasCls(k, 'fig-pic') && hasCls(k, 'gp')).map((k) => kids(k)[0]).filter((e): e is Element => !!e && tag(e) === 'svg');
  dropRepeats(panels);
  for (const k of kids(root)) {
    if (!hasCls(k, 'fig-pic')) { columnAll(k, stay); continue; }
    const svg = kids(k)[0];
    // (a panel of a figure group keeps its shape: the group is laid out as one picture, figures/group.ts)
    if (svg && tag(svg) === 'svg') { splitCaptions(svg); dropNames(svg, (g) => zeroRise(g) || orphan(g) || nameless(g)); zeroReadings(svg);
      const again = repeatNames(svg);
      if (again.size) dropNames(svg, (g) => again.has(g));
      // (staying put, no name is stacked or moved to a column: PRINT_STAY)
      if (!stay) { evenNames(svg); if (!hasCls(k, 'gp')) columnNames(svg); }
    }
  }
}

/**
 * A figure's names on paper, now that it prints `figMm` wide. Staying put (`stay`, PRINT_STAY): each on the one printed type scale where the app set it (stayOnPaper). Moving (after the
 * lecture): each on the same type scale (printType) and slid off the ink and out of the faded edge (grow.ts placeNames), a column's names grown about their
 * column's edge, and each moved name's straight leader redrawn from its dot to the name's nearest side. `rightMm(y0, y1)` / `leftMm(y0, y1)`: how far a name may reach, mm from the figure's
 * left, between those heights (mm from its top): the words beside a plate.
 */
export function layNames(svg: Element, figMm: number, rightMm?: (y0: number, y1: number) => number, leftMm?: (y0: number, y1: number) => number, pageWords = '', stay = false,
  cut: Cut = NO_CUT): void {
  if (stay) stayOnPaper(svg, figMm, pageWords, cut);
  else placeOnPaper(svg, figMm, rightMm, leftMm, pageWords);
  // (then every leader is seen on paper: seeAllLeaders)
  const vb = viewBoxOf(svg);
  if (vb && figMm > 0) seeAllLeaders(svg, figMm / vb.w);
  // (the last step: each line of every name one text, set by the browser that prints it)
  oneTextPerLine(svg);
}

/** How many pairs of a figure's names stand within half a line of each other on the type scale at `figMm` wide, before any is slid (a copy is read). */
export function namesCrowded(svg: Element, figMm: number): number {
  const vb = viewBoxOf(svg), c = svg.cloneNode(true) as Element;
  if (!vb || !(figMm > 0)) return 0;
  printType(c, figMm / vb.w);
  const boxes = nameEls(c).flatMap((g) => { const b = parseName(g.getAttribute('data-name')); return b ? [b] : []; });
  let n = 0;
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i]!, b = boxes[j]!, air = 0.5 * LINE_PITCH * Math.min(a.f, b.f);
    if (a.x < b.x + b.w + air && b.x < a.x + a.w + air && a.y < b.y + b.h + air && b.y < a.y + a.h + air) n++;
  }
  return n;
}

/**
 * Each line of a name printed as ONE text that the printing browser sets, with no x of its own for any word, number or unit after the line's first (owner's capture, 14 Dec 2026, Safari:
 * "ortal vei n", a lone "P" on the leader, "10   mmHg"). Every x the notes hold for a name's texts was measured on the screen, in the screen's font, and every step that moves them
 * (evenNames, stackOf, stationsWhole) only estimates the printed widths; a word set at such an x lands on, or far from, the word before it once the page's font sets it. So the texts
 * of each line (in the order the screen read them) become the runs of one text from the line's left: each run a tspan in its own size, weight and ink, a space before it unless it touched
 * the one before on the screen (svg.ts gluedTexts, `data-glue`). A name's halo is set the same way under its letters. The name's box, grounds, place and transform are kept. Done once.
 */
export function oneTextPerLine(svg: Element): void {
  for (const g of nameEls(svg)) {
    if (g.getAttribute('data-lines') != null) continue;
    g.setAttribute('data-lines', '');
    const all = kids(g), texts = all.filter((t) => tag(t) === 'text' && t.getAttribute('transform') == null);
    if (!texts.length) continue;
    // (a halo text is one with a stroke: drawn under every letter, as the app's paint-order: stroke fill)
    const lines: { halo: boolean; y: number; size: number; ts: Element[] }[] = [];
    for (const t of texts) {
      const halo = t.getAttribute('stroke') != null, y = num(t, 'y'), size = num(t, 'font-size') || 12;
      const line = lines.find((l) => l.halo === halo && Math.abs(l.y - y) < 0.35 * Math.min(l.size, size));
      if (line) line.ts.push(t);
      else lines.push({ halo, y, size, ts: [t] });
    }
    const set = (l: (typeof lines)[number]): Element => {
      const first = l.ts[0]!, x = Math.min(...l.ts.map((t) => num(t, 'x')));
      const line = make(svg, 'text', { x: r1(x), y: first.getAttribute('y'), 'dominant-baseline': first.getAttribute('dominant-baseline') ?? 'central', 'font-size': first.getAttribute('font-size'),
        'data-line': '' });
      l.ts.forEach((t, k) => {
        const run = make(svg, 'tspan', {});
        for (const a of t.getAttributeNames()) {
          if (a === 'x' || a === 'y' || a === 'dominant-baseline' || a === 'data-glue') continue;
          // (opacity is not a tspan's: it is said as the run's fill and stroke opacity)
          if (a === 'opacity') { run.setAttribute('fill-opacity', t.getAttribute(a)!); run.setAttribute('stroke-opacity', t.getAttribute(a)!); continue; }
          run.setAttribute(a, t.getAttribute(a)!);
        }
        const said = (t.textContent ?? '').trim();
        run.textContent = k > 0 && t.getAttribute('data-glue') == null ? ` ${said}` : said;
        line.append(run);
      });
      return line;
    };
    const set1 = [...lines.filter((l) => l.halo), ...lines.filter((l) => !l.halo)].map(set);
    g.replaceChildren(...all.filter((e) => !texts.includes(e)), ...set1);
  }
}

/**
 * layNames staying put (PRINT_STAY): every name set on the one printed type scale where the app set it (printType), then the names that meet another slid along their leader, at most two
 * lines, or the less important left off (clearNames). No name is grown or shrunk to fit.
 */
function stayOnPaper(svg: Element, figMm: number, pageWords: string, cut: Cut = NO_CUT): void {
  const vb = viewBoxOf(svg);
  if (!vb || !(figMm > 0) || !nameEls(svg).length) return;
  const unit = figMm / vb.w;
  const pre = new Map(nameEls(svg).map((g) => [g, parseName(g.getAttribute('data-name'))] as const));
  printType(svg, unit);
  standOffMarks(svg, pre, MARK_SHARE * (picOf(svg, vb)?.w ?? vb.w));
  standOffNames(svg, pre, picOf(svg, vb)?.w ?? vb.w);
  const letter = svg.parentElement && hasCls(svg.parentElement, 'gp') ? { w: PANEL_LETTER_MM / unit, h: PANEL_LETTER_MM / unit } : null;
  clearNames(svg, picOf(svg, vb), pageWords, cutRoom(roomOf(vb, picOf(svg, vb), unit), cut, unit), letter);
}

/** A name grown onto a bracket it stood clear of is slid back off it, so the placing does not send it away (prehepatic Fig. 4). */
function standOffMarks(svg: Element, pre: ReadonlyMap<Element, NameBox | null>, limit: number): void {
  const marks = markBoxes(svg, new Set(marksOf(svg).leads.map((l) => l.el)), limit);
  const hit = (a: NameBox, m: NameBox): boolean => a.x < m.x + m.w + MARK_AIR && m.x < a.x + a.w + MARK_AIR && a.y < m.y + m.h + MARK_AIR && m.y < a.y + a.h + MARK_AIR;
  for (const g of nameEls(svg)) {
    const was = pre.get(g), now = parseName(g.getAttribute('data-name'));
    if (!was || !now) continue;
    for (const m of marks) {
      if (!hit(now, m) || hit(was, m)) continue;
      const right = was.x + was.w / 2 > m.x + m.w / 2, dx = right ? m.x + m.w + MARK_AIR - now.x : -(now.x + now.w + MARK_AIR - m.x);
      shift(g, dx, 0);
      g.setAttribute('data-name', boxAttr({ ...now, x: now.x + dx }));
      break;
    }
  }
}

/** Two pointless names that grew into each other are slid apart by half what they lack, before the placing (Fig. 4 FHVP, WHVP). */
function standOffNames(svg: Element, pre: ReadonlyMap<Element, NameBox | null>, picW: number): void {
  const gs = nameEls(svg), wide = (b: NameBox): NameBox => ({ ...b, w: b.w * (1 + WIDTH_SLACK) });
  const gap = (a: NameBox, b: NameBox): { x: number; y: number } => {
    const p = nameAir(a, b, picW);
    return { x: Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + p, y: Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + p };
  };
  for (let pass = 0; pass < gs.length; pass++) {
    let moved = false;
    for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) {
      const wa = pre.get(gs[i]!), wb = pre.get(gs[j]!), a = parseName(gs[i]!.getAttribute('data-name')), b = parseName(gs[j]!.getAttribute('data-name'));
      if (!wa || !wb || !a || !b || anchorOf(gs[i]!) || anchorOf(gs[j]!)) continue;
      const was = gap(wide(wa), wide(wb)), now = gap(wide(a), wide(b));
      if (now.x <= 0 || now.y <= 0 || (was.x > 0 && was.y > 0)) continue;
      const alongY = now.y <= now.x, d = alongY ? now.y : now.x, sgn = (alongY ? a.y + a.h / 2 <= b.y + b.h / 2 : a.x + a.w / 2 <= b.x + b.w / 2) ? -1 : 1;
      const mv = (g: Element, n: NameBox, k: number): void => {
        const dx = alongY ? 0 : k, dy = alongY ? k : 0;
        shift(g, dx, dy);
        g.setAttribute('data-name', boxAttr({ ...n, x: n.x + dx, y: n.y + dy }));
      };
      mv(gs[i]!, a, (sgn * d) / 2);
      mv(gs[j]!, b, (-sgn * d) / 2);
      moved = true;
    }
    if (!moved) break;
  }
}


const r2 = (v: number): string => String(Math.round(v * 100) / 100);
const keyOf = (t: Element): string => `${t.getAttribute('x')}|${t.getAttribute('y')}`;
/**
 * A numbered step of the figure (svg.ts isStepName: `data-marker`) printed as the marker the words use (handout.ts `.mk`): a dark disc of MARK_MM with its numeral in paper white, MARK_PT, centred
 * where the number stood. The name's box is the disc, so leaders, clearing and the page's room all see its real shape.
 */
function stepDisc(g: Element, unit: number): void {
  const b = parseName(g.getAttribute('data-name'));
  if (!b) return;
  const ink = nameInk(g), said = nameWords(g), r = (MARK_MM / 2) / unit, size = (MARK_PT * PT_MM) / unit, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const doc = g.ownerDocument, ns = 'http://www.w3.org/2000/svg';
  const disc = doc.createElementNS(ns, 'circle'), text = doc.createElementNS(ns, 'text');
  const ring = { stroke: STEP_RING, 'stroke-width': r2(STEP_RING_MM / unit) };
  for (const [k, v] of Object.entries({ cx: r2(cx), cy: r2(cy), r: r2(r), fill: ink, ...ring, 'data-step-disc': '' })) disc.setAttribute(k, v);
  const lead = emOf(said) * size;
  const face = { 'dominant-baseline': 'central', 'font-weight': '600', 'font-size': r2(size), 'font-family': FIGURE_FACE, fill: STEP_PAPER };
  for (const [k, v] of Object.entries({ x: r2(cx - lead / 2), y: r2(cy), ...face })) text.setAttribute(k, v);
  text.textContent = said;
  g.replaceChildren(disc, text);
  g.setAttribute('data-name', boxAttr({ x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, f: size }));
  g.setAttribute('data-lines', '');
  g.setAttribute('data-typed', '');
}
/** The paper's white, the ring that parts a disc from the picture under it, and the face the figure's names are set in. */
// lint-ok raw-colour: the notes' paper is white; a figure is a picture on it, outside the app's palette
const STEP_RING_MM = 0.25, STEP_PAPER = '#fff', STEP_RING = 'rgba(255, 255, 255, 0.9)';
const FIGURE_FACE = 'Inter, "Inter Fallback", system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

/**
 * Every name of a printed figure on the one type scale (grow.ts typeSet): its words, value and unit at PRINT_NAME_PT whatever the figure's printed width, the value's numeral medium and its
 * unit lighter; an organ's caption at PRINT_CAPTION_PT in tracked capitals. Each name keeps the side its leader meets. A turned reading (a catheter's brace) keeps its middle and its turn.
 * The name's box is its new one. Done once.
 */
export function printType(svg: Element, unit: number): void {
  const allNames = nameEls(svg);
  for (const g of allNames) {
    if (g.getAttribute('data-typed') != null) continue;
    g.setAttribute('data-typed', '');
    if (g.getAttribute('data-marker') != null) { stepDisc(g, unit); continue; }
    const cap = organCaption(g), size = (namePtOf(svg, cap, allNames.length, quietOf(g)) * PT_MM) / unit;
    const b = parseName(g.getAttribute('data-name')), texts = kids(g).filter((t) => tag(t) === 'text');
    if (!b || !texts.length) continue;
    const resize = (t: Element): void => {
      const s0 = num(t, 'font-size') || 12, sw = t.getAttribute('stroke-width');
      t.setAttribute('font-size', r2(size));
      // (a halo is a share of the letters' size)
      if (sw != null) t.setAttribute('stroke-width', r2((Number(sw) * size) / s0));
    };
    if (hasTurned(g) && PROBE_READ.test(nameWords(g))) { levelProbe(g, texts, size, resize); continue; }
    if (hasTurned(g)) {
      // (a turned text turns about its middle (svg.ts itemSvg): it keeps that middle at its new width)
      for (const t of texts) {
        const m = /rotate\((-?[\d.]+) (-?[\d.]+) (-?[\d.]+)\)/.exec(t.getAttribute('transform') ?? '');
        resize(t);
        if (m) t.setAttribute('x', r2(Number(m[2]) - (emOf(t.textContent ?? '') * size) / 2));
      }
      continue;
    }
    const set = typeSet(texts.map((t) => ({ key: keyOf(t), x: num(t, 'x'), y: num(t, 'y'), size: num(t, 'font-size') || 12, said: t.textContent ?? '',
      glue: t.getAttribute('data-glue') != null })), size, anchorOf(g), cap);
    if (!set) continue;
    const k = size / b.f;
    for (const e of kids(g)) {
      if (tag(e) === 'rect' && num(e, 'height') > 1.5 && num(e, 'width') > 1.5) {
        // (a chip's ground: round the name's new box, its margins at the name's new size)
        const x = num(e, 'x'), y = num(e, 'y');
        e.setAttribute('x', r2(set.box.x - (b.x - x) * k)); e.setAttribute('y', r2(set.box.y - (b.y - y) * k));
        e.setAttribute('width', r2(set.box.w + (num(e, 'width') - b.w) * k)); e.setAttribute('height', r2(set.box.h + (num(e, 'height') - b.h) * k));
        continue;
      }
      if (tag(e) !== 'text') continue;
      const p = set.at.get(keyOf(e));
      if (!p) continue;
      resize(e);
      e.setAttribute('x', r2(p.x));
      e.setAttribute('y', r2(p.y));
      if (p.role === 'value') e.setAttribute('font-weight', VALUE_WEIGHT);
      else if (p.role === 'unit') e.setAttribute('font-weight', UNIT_WEIGHT);
      if (cap) e.setAttribute('letter-spacing', r2(set.track));
    }
    g.setAttribute('data-name', boxAttr(set.box));
  }
}

/** A probe's reading (the FibroScan's screen: "23.7 kPa"), which the app turns with the probe's body. */
const PROBE_READ = /\bkPa\b/;
/** How far a probe's level reading stands from the probe's axis, in the screen's units (the body is about 24 across): clear of the probe's drawing. */
export const PROBE_CLEAR = 16;
/**
 * A probe's reading set level on paper, never turned (design lead's N5, 15 Dec 2026: "23.7 kPa" turned with the probe, struck through by it and cut, "28.3 kP"): its number and unit on one
 * line at the name's size, standing beside the probe's screen, PROBE_CLEAR off the probe's axis on the side away from the picture's middle, so the probe never crosses it. The point it
 * names is the probe's screen; clearNames then keeps it inside the figure's box.
 */
function levelProbe(g: Element, texts: Element[], size: number, resize: (t: Element) => void): void {
  const turns = texts.flatMap((t) => {
    const m = /rotate\((-?[\d.]+) (-?[\d.]+) (-?[\d.]+)\)/.exec(t.getAttribute('transform') ?? '');
    return m ? [{ t, a: Number(m[1]), x: Number(m[2]), y: Number(m[3]) }] : [];
  });
  if (!turns.length) return;
  const th = (turns[0]!.a * Math.PI) / 180, ux = Math.cos(th), uy = Math.sin(th);
  const mid = { x: turns.reduce((s, o) => s + o.x, 0) / turns.length, y: turns.reduce((s, o) => s + o.y, 0) / turns.length };
  // (the reading's texts in the order they read along the probe; a halo and its ink share a place)
  const order = [...new Map([...turns].sort((p, q) => (p.x * ux + p.y * uy) - (q.x * ux + q.y * uy)).map((o) => [`${r1(o.x)} ${r1(o.y)}`, o] as const)).keys()];
  const words = order.map((k) => turns.find((o) => `${r1(o.x)} ${r1(o.y)}` === k)!.t.textContent?.trim() ?? '');
  const widths = words.map((w) => emOf(w) * size), gap = 0.27 * size, w = widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, words.length - 1), h = LINE_PITCH * size;
  // (beside the probe: off its axis along its normal, the side away from the picture's middle; the box's reach along that normal is added so no corner meets the probe)
  const svg = g.parentElement, vb = svg ? viewBoxOf(svg) : null, cx = vb ? vb.x + vb.w / 2 : mid.x, cy = vb ? vb.y + vb.h / 2 : mid.y;
  let nx = -uy, ny = ux;
  if (nx * (mid.x - cx) + ny * (mid.y - cy) < 0) { nx = -nx; ny = -ny; }
  const reach = Math.abs(nx) * (w / 2) + Math.abs(ny) * (h / 2), at = { x: mid.x + nx * (PROBE_CLEAR + reach), y: mid.y + ny * (PROBE_CLEAR + reach) };
  const x0 = at.x - w / 2, x = order.map((_, k) => x0 + widths.slice(0, k).reduce((a, b) => a + b, 0) + gap * k);
  for (const o of turns) {
    const k = order.indexOf(`${r1(o.x)} ${r1(o.y)}`);
    o.t.removeAttribute('transform');
    resize(o.t);
    o.t.setAttribute('x', r2(x[k]!));
    o.t.setAttribute('y', r2(at.y));
    o.t.setAttribute('font-weight', NUMERAL_SAID.test(words[k]!) ? VALUE_WEIGHT : UNIT_WEIGHT);
    if (k > 0) o.t.removeAttribute('data-glue');
  }
  g.setAttribute('data-name', boxAttr({ x: x0, y: at.y - h / 2, w, h, f: size }));
  g.setAttribute('data-anchor', `${r1(mid.x)} ${r1(mid.y)}`);
}
const NUMERAL_SAID = /^[+\u2212\u2013-]?\d[\d.,]*%?$/;

/** layNames' placing: the names grown, slid, stacked, dropped and their leaders redrawn, on the texts as the screen set them. */
function placeOnPaper(svg: Element, figMm: number, rightMm?: (y0: number, y1: number) => number, leftMm?: (y0: number, y1: number) => number, pageWords = ''): void {
  const vb = viewBoxOf(svg), groups = nameEls(svg);
  if (!vb || !(figMm > 0) || !groups.length) return;
  const unit = figMm / vb.w, pic = picOf(svg, vb), panel = !!svg.parentElement && hasCls(svg.parentElement, 'gp'), plate = svg.getAttribute('data-plate') != null;
  const mm = (y: number): number => (y - vb.y) * unit, toX = (x: number): number => x / unit + vb.x;
  seeLeaders(svg, unit);
  for (const g of groups) {
    const col = /^[lr] (-?[\d.]+) (-?[\d.]+)$/.exec(g.getAttribute('data-col') ?? ''), b = parseName(g.getAttribute('data-name'));
    if (!col || !b) continue;
    const k = columnK(b.f, unit, namePtOf(svg, organCaption(g), groups.length, quietOf(g)));
    if (k > 1) g.setAttribute('transform', aboutTransform({ x: Number(col[1]), y: Number(col[2]) }, k));
  }
  // (each grown to its size on the one type scale: a name to PRINT_NAME_PT or DENSE_WIDE_NAME_PT on dense wide views, an organ's caption to PRINT_CAPTION_PT, grow.ts toSize)
  const ok = groups.flatMap((g) => {
    const b = g.getAttribute('data-col') == null ? parseName(g.getAttribute('data-name')) : null;
    return b ? [{ b: { ...b, pt: namePtOf(svg, organCaption(g), groups.length, quietOf(g)) }, g }] : [];
  });
  if (!ok.length) return;
  const names: NameIn[] = ok.map(({ b, g }) => ({ box: b, two: stackFor(g, b), anchor: anchorOf(g) }));
  const { dots, leads } = marksOf(svg);
  // (only a leader known to end at its name's anchor is moved with its name: grow.ts linkLeaders trueOnly)
  const links = linkLeaders(names.map((n) => n.box), dots, leads.map((l) => l.ends), pic.w, names.map((n) => n.anchor), true);
  for (const l of links) names[l.name]!.led = true;
  // (a plate is clipped whole, and a figure with no wrap design wears no fade: only the faded picture keeps its names inside its fade)
  const faded = svg.getAttribute('data-plate') == null && svg.getAttribute('data-whole') == null && svg.getAttribute('data-wrap') != null;
  const ink = panel ? withLetter(parseInkAttr(svg.getAttribute('data-ink')), pic, unit) : parseInkAttr(svg.getAttribute('data-ink'));
  const fit = (alive: readonly number[]): { laid: Laid[]; scale: number } => placeFit(alive.map((i) => names[i]!), pic, unit, {
    ...(rightMm ? { right: (y0: number, y1: number) => toX(rightMm(mm(y0), mm(y1))) } : {}),
    ...(leftMm ? { left: (y0: number, y1: number) => toX(leftMm(mm(y0), mm(y1))) } : {}),
    ink,
    inset: faded ? fadeInset(pic, SEAM, GRID_W, FEATHER) : svg.getAttribute('data-plate') != null ? PLATE_AIR * pic.w : 0,
    // (a panel of a group or a plate has no column beside it: a name no ground nearby holds goes to clear ground anywhere in the panel, a leader back to where it stood)
    ...(panel || plate ? { anywhere: true } : {}),
  });
  // (names are set, then judged: an organ's caption is left out where it cannot stand on clear ground or clear of another name, as a textbook leaves a label off a crowded figure; owner's
  // audit, 14 Dec 2026, "leave out names the section doesn't need". Then no two names may meet, and none may print under the floor because it was made smaller to clear another: the name
  // that matters least is left off, the rest are set again with its room, until none does; owner's audit item 7, "where they cannot all fit, the least important drop")
  // (before a name is left off it is slid along its own leader, away from its point and the crowd, a step at a time (design lead, 14 Dec 2026); and a name the page's words mention is
  // never left off: unfit)
  const alive = ok.map((_, i) => i), off = new Set<number>(), pushed = new Map<number, Laid>(), tried = new Set<number>();
  const said = pageWords.toLowerCase(), mentioned = ok.map(({ g }) => mentions(said, g));
  const inset = faded ? fadeInset(pic, SEAM, GRID_W, FEATHER) : plate ? PLATE_AIR * pic.w : 0, sums = ink ? inkSums(ink) : null;
  let laid: Laid[] = [], capOff = new Set<Element>();
  for (;;) {
    const set = alive.length ? fit(alive) : { laid: [], scale: 1 };
    laid = set.laid.map((l, pos) => pushed.get(alive[pos]!) ?? l);
    // (a caption the page's words mention is never left off: where it had to leave its organ it keeps a leader back to where the app set it, on that organ)
    laid = laid.map((l, pos) => (mentioned[alive[pos]!] ? homeLed(ok[alive[pos]!]!.g, names[alive[pos]!]!, l) : l));
    capOff = droppedCaptions(alive.map((i) => ok[i]!.g), alive.map((i) => names[i]!), laid, pic.w, alive.map((i) => mentioned[i]!));
    const gone = unfit(alive.map((i) => ok[i]!.g), alive.map((i) => names[i]!), laid, set.scale, pic.w, unit, capOff, alive.map((i) => mentioned[i]!));
    if (gone < 0) break;
    const oi = alive[gone]!;
    if (!tried.has(oi)) {
      tried.add(oi);
      const link = links.find((l) => l.name === oi), at = link?.dot ?? names[oi]!.anchor ?? null;
      const moved = at ? alongLeader(gone, at, alive.map((i) => names[i]!), laid, pic, inset, ink && sums ? { ink, sums } : null) : null;
      if (moved) { pushed.set(oi, link ? moved : { ...moved, from: { ...at! } }); continue; }
    }
    off.add(oi);
    alive.splice(gone, 1);
  }
  const swap = new Map<Element, Element>(), added: Element[] = [], covered = new Set<Element>();
  alive.forEach((oi, pos) => {
    const { g } = ok[oi]!, n = names[oi]!, gr = laid[pos]!;
    if (capOff.has(g)) return;
    let box = n.box;
    if (gr.two && n.two) { setStacked(g, n.two, 'l'); box = n.two.box; }
    if (!(gr.k > 1 || gr.dx || gr.dy || gr.two)) return;
    g.setAttribute('transform', growTransform(box, gr));
    // (its leader from its dot to the nearest side of where the name now stands; one whose dot the name now covers is left as it was)
    const link = links.find((x) => x.name === oi);
    const w = box.w * gr.k, h = box.h * gr.k, x = box.x + box.w / 2 - w / 2 + gr.dx, y = box.y + box.h / 2 - h / 2 + gr.dy;
    if (!link) {
      // (a name with no leader of its own that went far for clear ground draws one, from the point its label names (its anchor: grow.ts placeNames) to the nearest side of where it
      // stands, with the app's dot there; a name with no anchor never goes far)
      if (!gr.from) return;
      const end = { x: Math.max(x, Math.min(x + w, gr.from.x)), y: Math.max(y, Math.min(y + h, gr.from.y)) };
      // (in the name's own ink (its painted text, never the halo copy, whose fill is clear), as the app draws a name's leader, and seen all the way: seeLeaders)
      const ink = nameInk(g);
      added.push(...seenLead(svg, make(svg, 'line', { x1: r1(gr.from.x), y1: r1(gr.from.y), x2: r1(end.x), y2: r1(end.y), stroke: ink, 'stroke-width': r1(FAR_LEAD.w * pic.w),
        'stroke-linecap': 'round', opacity: FAR_LEAD.op, 'data-far': '' }), unit));
      added.push(make(svg, 'circle', { cx: r1(gr.from.x), cy: r1(gr.from.y), r: r1(DOT_R * pic.w), fill: solid(ink), opacity: '0.85', 'data-anchor-dot': '' }));
      return;
    }
    const end = { x: Math.max(x, Math.min(x + w, link.dot.x)), y: Math.max(y, Math.min(y + h, link.dot.y)) };
    // (a name that now stands over the point it names needs no leader: the leader, left as the app drew it, pointed from there to where the name no longer is; it goes, and the dot under the
    // words with it)
    if (end.x === link.dot.x && end.y === link.dot.y) { covered.add(leads[link.lead]!.el); for (const d of dotsAt(svg, link.dot)) covered.add(d); return; }
    const el = leads[link.lead]!.el, from = leads[link.lead]!.ends[link.at];
    if (tag(el) === 'line') {
      const e = link.at === 0 ? '2' : '1';
      el.setAttribute(`x${e}`, r1(end.x));
      el.setAttribute(`y${e}`, r1(end.y));
      return;
    }
    const p = leadPaint(el);
    swap.set(el, make(svg, 'line', { x1: r1(from.x), y1: r1(from.y), x2: r1(end.x), y2: r1(end.y), stroke: p.color, 'stroke-width': p.w, 'stroke-linecap': 'round', opacity: p.op }));
  });
  // (a name left off takes its dot and its leader with it: a dot is only drawn where a name points from it; a reading left off is kept on the figure for its caption, `data-dropped`)
  // (found by every guess, the leaders a name with no anchor hangs on too: one that is never moved is still taken away with its name)
  const anyLinks = linkLeaders(names.map((n) => n.box), dots, leads.map((l) => l.ends), pic.w, names.map((n) => n.anchor));
  const gone = marksWith(svg, ok.map((o) => o.g), anyLinks, leads, new Set([...off].map((i) => ok[i]!.g).concat(ok.filter((o) => capOff.has(o.g)).map((o) => o.g))));
  for (const e of covered) gone.add(e);
  const lost = [...off].map((i) => ok[i]!.g).filter((g) => !organCaption(g)).map(nameWords).filter(Boolean);
  if (lost.length) svg.setAttribute('data-dropped', lost.join('; '));
  if (!swap.size && !added.length && !gone.size) return;
  // (the leaders drawn here go over the picture and under every name)
  const im = kids(svg).find((e) => tag(e) === 'image');
  svg.replaceChildren(...kids(svg).flatMap((e) => (gone.has(e) ? [] : e === im ? [e, ...added] : [swap.get(e) ?? e])));
}

/**
 * The index (into `gs`) of the name to leave off a laid figure, or -1 when every name stands: one that still meets another name, or one made smaller than FLOOR_PT to clear another (smaller
 * than its size at the figure's chosen scale, so a name a small print merely cannot grow is not one). The name of least importance among them goes: an organ's caption, then a name with no
 * reading, then a reading, then a gradient (HVPG, PPG, the slide's key readings); of two alike, the one still on ink, then the later.
 */
function unfit(gs: readonly Element[], names: readonly NameIn[], laid: readonly Laid[], scale: number, picW: number, unit: number, capOff: ReadonlySet<Element>,
  kept: readonly boolean[] = []): number {
  const rect = (i: number): { x: number; y: number; w: number; h: number } => {
    const n = names[i]!, g = laid[i]!, b = g.two && n.two ? n.two.box : n.box, w = b.w * g.k, h = b.h * g.k;
    return { x: b.x + b.w / 2 - w / 2 + g.dx, y: b.y + b.h / 2 - h / 2 + g.dy, w, h };
  };
  const rs = names.map((_, i) => rect(i)), bad = new Set<number>();
  const live = (i: number): boolean => !capOff.has(gs[i]!);
  for (let i = 0; i < names.length; i++) {
    if (!live(i)) continue;
    const b = names[i]!.box, full = Math.min(GROW_MAX, Math.max(1, (NAME_PT * scale * PT_MM) / (b.f * unit)));
    if ((b.f * laid[i]!.k * unit) / PT_MM < FLOOR_PT && laid[i]!.k < 0.97 * full) bad.add(i);
    for (let j = i + 1; j < names.length; j++) {
      // (two names keep a share of a line clear between them, so neither reads as a line of the other: grow.ts nameAir)
      const a = rs[i]!, o = rs[j]!, pad = nameAir(a, o, picW);
      if (live(j) && a.x < o.x + o.w + pad && o.x < a.x + a.w + pad && a.y < o.y + o.h + pad && o.y < a.y + a.h + pad) { bad.add(i); bad.add(j); }
    }
  }
  // (a name the page's words mention is never the one left off: its figure keeps it however crowded, design lead 14 Dec 2026)
  for (const i of [...bad]) if (kept[i]) bad.delete(i);
  if (!bad.size) return -1;
  const rank = (i: number): number => {
    const said = nameWords(gs[i]!);
    return organCaption(gs[i]!) ? 0 : /\b(?:HVPG|PPG|PSG|EUS)\b/.test(said) ? 3 : /\d/.test(said) ? 2 : 1;
  };
  return [...bad].sort((a, b) => rank(a) - rank(b) || (laid[b]!.cost ?? 0) - (laid[a]!.cost ?? 0) || b - a)[0]!;
}

/**
 * The names of one figure that say a structure another name of it already says, with nothing more (design lead's N4, 15 Dec 2026: "DIPS" printed twice on one stent, the stent's own mark
 * and its reading "DIPS 8 mm", tips-complete Fig. 18, budd-chiari Fig. 8b): a name with no reading whose words lead another name's is the repeat, or, of two alike with no reading, the
 * later. A structure with two readings keeps both. Organ captions are left to their own rule.
 */
export function repeatNames(svg: Element): Set<Element> {
  const gs = nameEls(svg).filter((g) => !organCaption(g)), out = new Set<Element>();
  gs.forEach((g, i) => {
    const lead = structureOf(g);
    if (lead.length < 2 || /\d/.test(nameWords(g))) return;
    if (gs.some((o, j) => o !== g && structureOf(o) === lead && (/\d/.test(nameWords(o)) || j < i))) out.add(g);
  });
  return out;
}

/** The steps a name about to be left off is tried at, along its leader, in its own heights. */
const ALONG_STEP = 0.6, ALONG_STEPS = 10;
/**
 * A place for name `i` of a laid figure along its leader: from the point it names through where it stands, onward, a step of ALONG_STEP of its height at a time, the first place clear of every
 * other name (grow.ts nameAir) and inside the picture's shown part, on no more ink than it stands on now. Null where there is none; the name is then left off.
 */
function alongLeader(i: number, at: Pt, names: readonly NameIn[], laid: readonly Laid[], pic: { w: number; h: number }, inset: number,
  paint: { ink: Ink; sums: Float64Array } | null): Laid | null {
  const rect = (j: number, g: Laid = laid[j]!): { x: number; y: number; w: number; h: number } => {
    const n = names[j]!, b = g.two && n.two ? n.two.box : n.box, w = b.w * g.k, h = b.h * g.k;
    return { x: b.x + b.w / 2 - w / 2 + g.dx, y: b.y + b.h / 2 - h / 2 + g.dy, w, h };
  };
  const r = rect(i), cx = r.x + r.w / 2, cy = r.y + r.h / 2, len = Math.hypot(cx - at.x, cy - at.y);
  const ux = len > 1e-6 ? (cx - at.x) / len : 0, uy = len > 1e-6 ? (cy - at.y) / len : -1;
  const others = laid.map((_, j) => (j === i ? null : rect(j))).filter((o): o is NonNullable<typeof o> => !!o);
  const cost = (b: typeof r): number => (paint ? inkCost(paint.ink, paint.sums, b, pic, 0) : 0), now = cost(r);
  for (let k = 1; k <= ALONG_STEPS; k++) {
    const d = k * ALONG_STEP * r.h, b = { ...r, x: r.x + ux * d, y: r.y + uy * d };
    if (b.x < inset || b.y < inset || b.x + b.w > pic.w - inset || b.y + b.h > pic.h - inset) break;
    const clear = others.every((o) => { const p = nameAir(b, o, pic.w); return !(b.x < o.x + o.w + p && o.x < b.x + b.w + p && b.y < o.y + o.h + p && o.y < b.y + b.h + p); });
    if (clear && cost(b) <= now + 1e-9) return { ...laid[i]!, dx: Math.round((laid[i]!.dx + ux * d) * 10) / 10, dy: Math.round((laid[i]!.dy + uy * d) * 10) / 10 };
  }
  return null;
}

/** A far leader (data-far) seen all the way: at least LEAD_MIN_MM wide on paper, nearly opaque, over a paper halo that parts it from the drawing under it. Done once. */
function seenLead(svg: Element, lead: Element, unit: number): Element[] {
  const w = Math.max(Number(lead.getAttribute('stroke-width') ?? 0), LEAD_MIN_MM / unit);
  lead.setAttribute('stroke-width', r1(w));
  lead.setAttribute('stroke', solid(lead.getAttribute('stroke') ?? 'currentColor'));
  lead.setAttribute('opacity', LEAD_OPACITY);
  lead.setAttribute('data-seen', '');
  const halo = make(svg, tag(lead), { stroke: LEAD_HALO, 'stroke-width': r1(w + (2 * HALO_MM) / unit), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', 'data-halo': '' });
  for (const a of ['d', 'x1', 'y1', 'x2', 'y2']) if (lead.getAttribute(a) != null) halo.setAttribute(a, lead.getAttribute(a)!);
  return [halo, lead];
}
/** Every far leader the columns drew (names-dom.ts columnNames) made visible at the printed size, once the figure's width is known. */
function seeLeaders(svg: Element, unit: number): void {
  const far = kids(svg).filter((e) => e.getAttribute('data-far') != null && e.getAttribute('data-seen') == null);
  if (!far.length) return;
  const set = new Map(far.map((e) => [e, seenLead(svg, e, unit)] as const));
  svg.replaceChildren(...kids(svg).flatMap((e) => set.get(e) ?? [e]));
}

/**
 * Every leader of a printed figure seen all the way, as a far one is (seenLead): the app's own (a line, a box one pixel thin, a path), where they stand now, each a straight line in its
 * ink at full strength, at least LEAD_MIN_MM wide on paper, over a paper halo. The app draws a leader one screen pixel wide at half strength; printed at a figure's width that is a rule
 * a tenth of a millimetre wide at half ink, lost over the tissue it crosses (Mohammad, 14 Dec 2026: "leaders aren't visible"; the Lobule's leaders in the render at 39805c89f were
 * drawn to their structures and could not be seen). Done once.
 */
function seeAllLeaders(svg: Element, unit: number): void {
  const { leads } = marksOf(svg), set = new Map<Element, Element[]>();
  for (const { el, ends } of leads) {
    if (el.getAttribute('data-seen') != null || el.getAttribute('data-halo') != null) continue;
    const p = leadPaint(el);
    if (tag(el) === 'line') { el.setAttribute('stroke', solid(p.color)); set.set(el, seenLead(svg, el, unit)); continue; }
    if (tag(el) === 'path') {
      // (a path keeps its own shape and place (its transform scales its width): only its paint changes, and a halo of the same path goes under it)
      const k = pathPlace(el)?.scale ?? 1, w = Math.max(Number(el.getAttribute('stroke-width') ?? 1), LEAD_MIN_MM / unit / k);
      el.setAttribute('stroke', solid(p.color)); el.setAttribute('stroke-width', r1(w)); el.setAttribute('opacity', LEAD_OPACITY); el.setAttribute('data-seen', '');
      const halo = make(svg, 'path', { d: el.getAttribute('d'), transform: el.getAttribute('transform'), stroke: LEAD_HALO, 'stroke-width': r1(w + (2 * HALO_MM) / unit / k),
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', 'data-halo': '' });
      set.set(el, [halo, el]);
      continue;
    }
    // (a box one pixel thin: the same rule as a line)
    const line = make(svg, 'line', { x1: r1(ends[0].x), y1: r1(ends[0].y), x2: r1(ends[1].x), y2: r1(ends[1].y), stroke: solid(p.color), 'stroke-width': p.w, 'stroke-linecap': 'round' });
    set.set(el, seenLead(svg, line, unit));
  }
  if (set.size) svg.replaceChildren(...kids(svg).flatMap((e) => set.get(e) ?? [e]));
}
/** The furthest an organ caption may be slid from where the app set it, in its own heights. */
const CAPTION_SLIDE = 1.5;
/** The organ captions a laid figure leaves out: one that still stands on ink, or meets another name, after every name has been placed. */
function droppedCaptions(gs: readonly Element[], names: readonly NameIn[], laid: readonly Laid[], picW: number, kept: readonly boolean[] = []): Set<Element> {
  const out = new Set<Element>(), pad = NAME_AIR * picW * 0.5;
  const rect = (i: number): { x: number; y: number; w: number; h: number } => {
    const n = names[i]!, g = laid[i]!, b = g.two && n.two ? n.two.box : n.box, w = b.w * g.k, h = b.h * g.k;
    return { x: b.x + b.w / 2 - w / 2 + g.dx, y: b.y + b.h / 2 - h / 2 + g.dy, w, h };
  };
  // (a caption names the organ it stands on and has no leader: one that had to go further than CAPTION_SLIDE of its own height from where the app set it stands on another organ, and is
  // left off (owner's audit, 14 Dec 2026: RIGHT ATRIUM printed on the liver, the varices and the colon))
  gs.forEach((g, i) => {
    if (!organCaption(g) || kept[i]) return;
    const l = laid[i]!, n = names[i]!, h = (l.two && n.two ? n.two.box : n.box).h * l.k;
    if ((l.cost ?? 0) > 0 || l.from || Math.hypot(l.dx, l.dy) > CAPTION_SLIDE * h) out.add(g);
  });
  const rs = gs.map((_, i) => rect(i));
  gs.forEach((g, i) => {
    if (out.has(g) || !organCaption(g) || kept[i]) return;
    // (and it keeps three quarters of its own height clear of every other name, so it never reads as a line of the name above it: KIDNEY under the IMV's reading, circulation Fig. 1)
    const r = rs[i]!, air = Math.max(pad, CAPTION_AIR * r.h);
    const hit = rs.some((o, j) => j !== i && !out.has(gs[j]!) && r.x < o.x + o.w + air && o.x < r.x + r.w + air && r.y < o.y + o.h + air && o.y < r.y + r.h + air);
    if (hit) out.add(g);
  });
  return out;
}

/** The air an organ's caption keeps from every other name, in its own heights: more than a line's leading (about a quarter), so it never reads as one more line of the name beside it. */
const CAPTION_AIR = 0.75;

/** A caption that went further than CAPTION_SLIDE of its height from where the app set it, given a leader to the point its label names (its organ); any other laid name as it is. */
function homeLed(g: Element, n: NameIn, l: Laid): Laid {
  if (!organCaption(g) || l.from || !n.anchor) return l;
  const b = l.two && n.two ? n.two.box : n.box;
  return Math.hypot(l.dx, l.dy) > CAPTION_SLIDE * b.h * l.k ? { ...l, from: { ...n.anchor } } : l;
}

/** A panel's letter (handout.ts .gp-no: 1.6 mm in, 0.8 mm down, about 4 mm square) as ink, so no name stands under it. */
const LETTER_MM = { w: 7, h: 6 };
function withLetter(ink: Ink | null, pic: { w: number; h: number }, unit: number): Ink | null {
  if (!ink) return ink;
  const grid = Uint8Array.from(ink.grid), sx = ink.w / pic.w, sy = ink.h / pic.h;
  const c1 = Math.min(ink.w, Math.ceil((LETTER_MM.w / unit) * sx)), r1 = Math.min(ink.h, Math.ceil((LETTER_MM.h / unit) * sy));
  for (let r = 0; r < r1; r++) for (let c = 0; c < c1; c++) grid[r * ink.w + c] = 1;
  return { w: ink.w, h: ink.h, grid };
}

/** A leader drawn for a name that went far from where it stood: its width a share of the picture's width, and its opacity. */
const FAR_LEAD = { w: 1.2 / 818, op: '0.7' };
