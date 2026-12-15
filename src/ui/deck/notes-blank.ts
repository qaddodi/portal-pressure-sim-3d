// The blank of a laid notes sheet, one measure for the page maker that picks between a sheet's versions (notes-pages.ts) and the node model that judges the laid talks
// (tests/notes-model-dom.ts): layout round 4, 15 Dec 2026. The page maker's own score had counted only columns short of their region, paper beside a plate's figure and the page's foot,
// so a version whose figures stood narrow in their columns, or with half their box empty, passed for full (encephalopathy p8 and p9 near 0.7 full by the score, half empty to the eye).
// Here the air in and beside every figure and table counts by its area as well, the way the eye reads the page.
import { AIR_MM, colOf, roomOf } from './notes-wrap.ts';

/** What the measure reads of a box: its own size, px. */
export type Metric = (e: HTMLElement, k: 'offsetHeight' | 'clientHeight' | 'clientWidth') => number;
/** The blank of one sheet: its share of the type area, how much of the page the sheet fills, mm2 by cause (as shares), and each column's foot, mm, with whether it is in the sheet's last region. */
export interface Blank { blank: number; fill: number; why: Record<string, number>; feet: { mm: number; last: boolean }[]; foot: number }

const kids = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[];
const has = (e: Element, c: string): boolean => (typeof e.className === 'string' ? e.className : (e.getAttribute('class') ?? '')).split(' ').includes(c);
const nums = (s: string | null): number[] => (s ?? '').split(',').map(Number);

/**
 * The blank of `sheet` laid in a type area of `box` (roomOf): columns short of their region (the last region's to the sheet's foot, unless the sheet ends the notes), paper beside a plate's
 * figure its words did not reach, air beside a figure or table set narrower than the measure it stands in, the air inside a figure's own box (the share of each row of its outline it draws
 * nothing in, read from both sides: `data-wrap`, `data-wrap-l`; left out with `inner` false), and paper under the last row. On the notes' last sheet the area ends where the notes do.
 */
export function sheetBlank(sheet: HTMLElement, box: Parameters<typeof roomOf>[0], last: boolean, px: Metric, inner = true): Blank {
  const page = roomOf(box), col = colOf(page.w), mm = (v: number): number => (v * 25.4) / 96;
  let gone = 0, used = 0;
  const why: Record<string, number> = {}, feet: Blank['feet'] = [];
  const add = (k: string, a: number): void => { gone += a; why[k] = (why[k] ?? 0) + a / (page.w * page.h); };
  const air = (e: HTMLElement, room: number): void => {
    const tag = e.tagName.toLowerCase();
    if (tag === 'svg' || tag === 'table') {
      const w = mm(px(e, 'clientWidth')), h = mm(px(e, 'offsetHeight') || px(e, 'clientHeight'));
      if (w < room - 1 && tag === 'svg') add('figure air', (room - w) * h);
      const r = nums(e.getAttribute('data-wrap')), l = nums(e.getAttribute('data-wrap-l'));
      if (inner && r.length > 1 && l.length === r.length) add('figure air', (w * h * r.reduce((a, v, i) => a + Math.min(1, Math.max(0, 1 - (v + l[i]! - 1))), 0)) / r.length);
      return;
    }
    if (has(e, 'gp-grid')) return;
    for (const k of kids(e)) air(k, room);
  };
  const regions = kids(sheet).filter((k) => has(k, 'cols'));
  for (const k of kids(sheet)) {
    if (has(k, 'sheet-head') || has(k, 'sheet-foot')) continue;
    if (has(k, 'cols')) {
      const hs = kids(k).map((c) => kids(c).reduce((a, x) => a + mm(px(x, 'offsetHeight')), 0));
      const lastRegion = k === regions.at(-1), rh = lastRegion && last ? Math.max(0, ...hs) : mm(px(k, 'clientHeight'));
      used += rh;
      for (const h of hs) { add(lastRegion ? 'column feet' : 'columns over a band', Math.max(0, rh - h) * col); feet.push({ mm: Math.max(0, rh - h), last: lastRegion }); }
      for (const c of kids(k)) air(c, col);
      continue;
    }
    const h = mm(px(k, 'offsetHeight'));
    used += h;
    if (has(k, 'plate-band')) {
      for (const body of kids(k).flatMap(kids).filter((x) => has(x, 'plate-body'))) {
        const text = kids(body).find((x) => has(x, 'plate-text'));
        const fh = parseFloat(body.style.getPropertyValue('--fh')) || 0, fw = parseFloat(body.style.getPropertyValue('--fw')) || 0;
        const words = text ? kids(text).filter((x) => !has(x, 'plate-sp')).reduce((a, x) => a + mm(px(x, 'offsetHeight')), 0) : 0;
        add('beside a plate', Math.max(0, fh - words) * Math.max(0, page.w - fw - AIR_MM));
        for (const f of kids(body).filter((x) => has(x, 'fig'))) air(f, fw);
      }
    } else if (has(k, 'wide-band')) air(k, page.w);
  }
  const area = last ? Math.max(1, used) : page.h, foot = Math.max(0, page.h - used);
  if (!last) add('page foot', foot * page.w);
  return { blank: Math.min(1, gone / (page.w * area)), fill: used / page.h, why, feet, foot: last ? 0 : foot };
}
