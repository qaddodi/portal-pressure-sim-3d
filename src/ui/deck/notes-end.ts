// The opening and the end of the printed Lecture notes, finished once the sheets are laid (called by notes-pages.ts lay, after the composer: nothing here decides where a block goes).
//   numberOutline: each line of "In this chapter" gets the page its first block is printed on, as a textbook's contents do (the slot is in the markup from the start: handout.ts outlineItem).
//   fitEnd: the chapter review (More questions, Check what you remember) is set at the largest scale the last sheet takes, so a short review fills its page in larger type instead of
//     standing in a corner over blank paper (owner brief 14 Dec: "no cramped tiny type, no empty voids").
//     The scale is --e on a sheet (the one that holds the review) and the air between questions --g on the last; handout.ts sets the review by them.

import { readMetric } from '../layout-snap.ts';

const kids = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[];
const cls = (e: Element, c: string): boolean => (typeof e.className === 'string' ? e.className : (e.getAttribute('class') ?? '')).split(' ').includes(c);
const walk = (e: HTMLElement, f: (k: HTMLElement) => void): void => { for (const k of kids(e)) { f(k); walk(k, f); } };
const has = (e: HTMLElement, c: string): boolean => { let hit = false; walk(e, (k) => { if (cls(k, c)) hit = true; }); return hit; };

/** The scales the review may be set at, largest first (1 is how it is set unless it is found to fit larger). */
export const END_SCALES = [1.3, 1.24, 1.18, 1.12, 1.06] as const;

/** The air between the review's questions, as a multiple of the usual (--g on the last sheet), tried largest first once the type is at its largest: a short review is set open. */
export const END_AIR = [2.4, 2.1, 1.8, 1.5, 1.25] as const;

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

/** Sets the chapter review of each sheet that holds it at the largest of END_SCALES that sheet takes (the region that holds it is let out to the room its sheet has), then opens
 *  the air between the last sheet's questions as far as that sheet takes it. A sheet that is full already (the review begins under the summary) keeps the usual size. */
export function fitEnd(host: HTMLElement): void {
  const sheets = kids(host), last = sheets.at(-1);
  if (!last || !has(last, 'check')) return;
  for (const sheet of sheets.filter((s) => has(s, 'check'))) {
    // (each region that holds the review was given the height its balanced columns held; it grows into the room under it)
    const regions = kids(sheet).filter((r) => cls(r, 'cols') && has(r, 'check'));
    const was = regions.map((r) => r.style.cssText);
    for (const r of regions) r.style.cssText = 'flex: 1 1 auto;';
    const at = END_SCALES.find((e) => { sheet.style.setProperty('--e', String(e)); return !over(sheet); });
    if (at === undefined) {
      sheet.style.removeProperty('--e');
      regions.forEach((r, i) => { r.style.cssText = was[i] ?? ''; });
      continue;
    }
    if (sheet !== last) continue;
    // (the air between the questions grows into the room that is left on the last sheet)
    if (!END_AIR.some((g) => { sheet.style.setProperty('--g', String(g)); return !over(sheet); })) sheet.style.removeProperty('--g');
  }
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
  fitEnd(host);
}
