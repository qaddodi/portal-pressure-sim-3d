// The opening and the end of the printed Lecture notes, finished once the sheets are laid (called by notes-pages.ts lay, after the composer: nothing here decides where a block goes).
//   numberOutline: each line of "In this chapter" gets the page its first block is printed on, as a textbook's contents do (the slot is in the markup from the start: handout.ts outlineItem).
//   fitEnd: the chapter review (More questions, Check what you remember) is set at the largest scale every sheet that holds it takes, so a short review fills its page in larger type instead
//     of standing in a corner over blank paper (owner brief 14 Dec: "no cramped tiny type, no empty voids"), and a review over two sheets is one size on both.
//     The scale is --e on each sheet that holds the review and the air between questions --g on the last when the review is on it alone; handout.ts sets the review by them.

import { readMetric } from '../layout-snap.ts';

const kids = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[];
const cls = (e: Element, c: string): boolean => (typeof e.className === 'string' ? e.className : (e.getAttribute('class') ?? '')).split(' ').includes(c);
const walk = (e: HTMLElement, f: (k: HTMLElement) => void): void => { for (const k of kids(e)) { f(k); walk(k, f); } };
const has = (e: HTMLElement, c: string): boolean => { let hit = false; walk(e, (k) => { if (cls(k, c)) hit = true; }); return hit; };

/** The scales the review may be set at, largest first (1 is how it is set unless it is found to fit larger). */
export const END_SCALES = [1.3, 1.24, 1.18, 1.12, 1.06] as const;

/** The air between the review's questions, as a multiple of the usual (--g on the last sheet), tried largest first once the type is at its largest: a short review is set open, never
 *  with more than half as much air again (at 2.4 a question stood alone in a band of blank paper: Sites 10, 14 Dec). */
export const END_AIR = [1.5, 1.25] as const;

/** The first number of a block's number in its title ("4–5" is 4). */
const firstNumber = (t: string): number => Number(/\d+/.exec(t)?.[0] ?? NaN);

/** Fills the page of each line of the running order: the sheet its first block starts on, counted from 1 as the folios are. A line whose block is not found keeps an empty slot. */
export function numberOutline(host: HTMLElement): void {
  const sheets = kids(host), start = new Map<number, number>();
  sheets.forEach((sh, i) => walk(sh, (k) => {
    if (k.tagName.toLowerCase() !== 'h2') return;
    const hn = kids(k).find((c) => cls(c, 'hn'));
    const n = hn ? firstNumber(hn.textContent ?? '') : NaN;
    if (Number.isFinite(n) && !start.has(n)) start.set(n, i + 1);
  }));
  for (const sh of sheets) {
    walk(sh, (li) => {
      if (li.tagName.toLowerCase() !== 'li' || !li.getAttribute('data-at')) return;
      const page = start.get(Number(li.getAttribute('data-at')));
      const slot = kids(li).find((c) => cls(c, 'pg'));
      if (slot && page) slot.textContent = String(page);
    });
  }
}

/** Whether a sheet's columns, or the sheet itself, hold more than they have room for. */
const over = (sheet: HTMLElement): boolean => readMetric(sheet, 'scrollHeight') > readMetric(sheet, 'clientHeight') + 0.5
  || kids(sheet).some((r) => cls(r, 'cols') && kids(r).some((c) => readMetric(c, 'scrollHeight') > readMetric(c, 'clientHeight') + 0.5));

/** Sets the chapter review at the largest of END_SCALES that every sheet holding it takes (the region that holds it is let out to the room its sheet has), then opens the air between the last
 *  sheet's questions as far as that sheet takes it. One scale for the whole review: a review that runs over two sheets printed its first at the usual size and its last a third larger, with
 *  twice and a half the air between questions, a list in two type sizes (Sites 9 and 10, 14 Dec: "insane proportions"). A sheet that is full already keeps the usual size, and so does all of it. */
export function fitEnd(host: HTMLElement): void {
  const sheets = kids(host), last = sheets.at(-1);
  if (!last || !has(last, 'check') || last.getAttribute('data-tight') != null) return;
  const holding = sheets.filter((s) => has(s, 'check') && s.getAttribute('data-tight') == null);
  // (each region that holds the review was given the height its balanced columns held; it grows into the room under it)
  const lets = holding.map((sheet) => {
    const regions = kids(sheet).filter((r) => cls(r, 'cols') && has(r, 'check'));
    const was = regions.map((r) => r.style.cssText);
    for (const r of regions) r.style.cssText = 'flex: 1 1 auto;';
    return { sheet, regions, was };
  });
  const fits = (e: number): boolean => holding.every((sheet) => { sheet.style.setProperty('--e', String(e)); return !over(sheet); });
  const at = END_SCALES.find(fits);
  if (at === undefined) {
    for (const { sheet, regions, was } of lets) { sheet.style.removeProperty('--e'); regions.forEach((r, i) => { r.style.cssText = was[i] ?? ''; }); }
    return;
  }
  for (const sheet of holding) sheet.style.setProperty('--e', String(at));
  // (the air between the questions grows into the room that is left on the last sheet, when the review is on that sheet alone: its questions all stand one way apart)
  if (holding.length > 1) return;
  if (!END_AIR.some((g) => { last.style.setProperty('--g', String(g)); return !over(last); })) last.style.removeProperty('--g');
}

/** The scales and the air a review is squeezed to, to take the questions of a last sheet that holds nothing else (largest first): none smaller than a textbook's footnote. */
const TIGHT: readonly (readonly [number, number])[] = [[1, 0.7], [0.96, 0.55], [0.92, 0.45], [0.9, 0.35], [0.88, 0.3]];

/** The last sheet that holds only the end of the review (a question or two alone on a page of blank paper, Tipping 6 of 6) is taken back onto the sheet before it, its review set a little
 *  closer, when that sheet takes them: the questions move, the colophon is set under them in the column (the foot is not changed, so the other column keeps its room), and the last sheet
 *  goes. At none of TIGHT the sheets are left as they were. */
export function pullBack(host: HTMLElement): void {
  const sheets = kids(host), last = sheets.at(-1), prev = sheets.at(-2);
  if (!last || !prev || !has(prev, 'check') || has(last, 'slide') || has(last, 'fig')) return;
  const sections = kids(last).filter((r) => cls(r, 'cols')).flatMap((r) => kids(r)).flatMap((c) => kids(c));
  if (!sections.length || !sections.every((x) => cls(x, 'check')) || sections.flatMap((x) => kids(x).filter((k) => k.tagName.toLowerCase() === 'ol')).length > 3) return;
  const region = kids(prev).filter((r) => cls(r, 'cols')).at(-1), into = region ? kids(region).at(-1) : undefined, tail = into ? kids(into).at(-1) : undefined;
  if (!region || !into || !tail || !cls(tail, 'check')) return;
  const was = region.style.cssText, foot = kids(last).find((k) => cls(k, 'sheet-foot'));
  const colophon = foot ? kids(foot).find((k) => cls(k, 'colophon')) : undefined, line = colophon?.textContent ?? '';
  // (a continued list joins the list it continues; a different list is set beside it as it was)
  const moved = sections.flatMap((x) => (x.className === tail.className ? kids(x) : [x]));
  const home = moved.map((m) => [m, m.parentElement as HTMLElement, m.nextElementSibling] as const);
  const note = last.ownerDocument.createElement('p');
  note.className = 'colophon';
  note.textContent = line;
  region.style.cssText = 'flex: 1 1 auto;';
  for (const m of moved) (cls(m, 'check') ? into : tail).append(m);
  if (line) into.append(note);
  for (const [e, g] of TIGHT) {
    prev.style.setProperty('--e', String(e));
    prev.style.setProperty('--g', String(g));
    if (over(prev)) continue;
    // (set as it was found to fit: fitEnd leaves it)
    prev.setAttribute('data-tight', '');
    // (in the hidden copy the sheets are laid in: nothing on screen goes)
    host.replaceChildren(...sheets.slice(0, -1));
    return;
  }
  prev.style.removeProperty('--e');
  prev.style.removeProperty('--g');
  region.style.cssText = was;
  note.replaceWith();
  for (const [m, parent, next] of [...home].reverse()) parent.insertBefore(m, next);
}

/** The readings a slide prints, each left out when the slide before printed it too with the same number (the model has not moved between two slides: Budd–Chiari printed
 *  "Portal vein pressure 24.0" under three slides in a row); `held` carries the last slide's readings from block to block, in the order the blocks print. */
export const freshReadout = <T extends { key: string; value: string; unit: string }>(held: { last: string[] }, rows: readonly T[]): T[] => {
  const id = (r: T): string => `${r.key}|${r.value}|${r.unit}`, before = new Set(held.last);
  held.last = rows.map(id);
  return rows.filter((r) => !before.has(id(r)));
};

/** Everything the notes finish once their sheets stand. */
export function finishSheets(host: HTMLElement): void {
  numberOutline(host);
  pullBack(host);
  fitEnd(host);
}
