/** Five panels two to a row, the caption in the sixth place: a full-page group grows into its sheet's blank, and no page break moves (owner, 25 Dec). */
import { readMetric } from '../layout-snap.ts';
import { GAP_SHARE } from './figures/group.ts';
import { sheetBlank } from './notes-blank.ts';
import { type Box, elKids, hasCls, pxMm } from './notes-lay-base.ts';

/** Two to a row must print the panels this much wider than three to a row, or the picture keeps its shape. */
const LARGER = 1.08;
/** Each step down while the sheet does not hold the wider panels. */
const STEP = 0.96;

const named = (e: HTMLElement, c: string): HTMLElement | undefined => elKids(e).find((k) => hasCls(k, c));
const over = (e: HTMLElement): boolean => readMetric(e, 'scrollHeight') > readMetric(e, 'clientHeight') + 0.5;

function setSide(sheet: HTMLElement, plate: HTMLElement): boolean {
  const body = named(plate, 'plate-body'), fig = body && elKids(body).find((k) => k.getAttribute('data-side') != null);
  if (!body || !fig || !hasCls(plate, 'at-c') || body.getAttribute('data-bleed') != null || body.getAttribute('data-bleed-both') != null) return false;
  const grid = named(fig, 'gp-grid'), text = named(body, 'plate-text'), foot = named(sheet, 'sheet-foot');
  const room = pxMm(readMetric(body, 'clientWidth')), was = pxMm(readMetric(fig, 'offsetWidth')), pw0 = Number(fig.getAttribute('data-pw')), pw = 0.5 - GAP_SHARE;
  if (!grid || !(room > 0 && was > 0 && pw0 > 0)) return false;
  const foot0 = foot ? readMetric(foot, 'offsetTop') : 0;
  const fits = (): boolean => !over(sheet) && !elKids(sheet).filter((k) => hasCls(k, 'cols')).some((r) => elKids(r).some(over))
    && (!foot || readMetric(foot, 'offsetTop') <= foot0 + 0.5);
  const marked = [plate, body, fig, ...(text ? [text] : [])].map((e) => [e, e.getAttribute('style')] as const), capW = body.getAttribute('data-cw');
  const under = elKids(fig).filter((k) => k !== grid), side = fig.ownerDocument.createElement('div');
  side.className = 'gp-side';
  side.append(...under);
  grid.append(side);
  grid.setAttribute('data-cols', '2');
  fig.style.setProperty('--pw', `${(pw * 100).toFixed(3)}%`);
  body.removeAttribute('data-cw');
  // (no words stand beside a group in the middle of the measure: the floats that trace it go, the body keeps its height)
  text?.style.setProperty('display', 'none');
  for (let w = room; w * pw > was * pw0 * LARGER; w *= STEP) {
    body.style.setProperty('--fw', `${w.toFixed(2)}mm`);
    plate.style.setProperty('--fx', `${((room - w) / 2).toFixed(2)}mm`);
    body.style.setProperty('--fh', `${pxMm(readMetric(fig, 'offsetHeight')).toFixed(2)}mm`);
    if (fits()) return true;
  }
  fig.append(...under);
  side.remove();
  grid.setAttribute('data-cols', '3');
  if (capW != null) body.setAttribute('data-cw', capW);
  for (const [e, style] of marked) if (style == null) e.removeAttribute('style'); else e.setAttribute('style', style);
  return false;
}

/** Every sheet but the last, before the sheets are filled and the pictures' names are placed at their printed size. Returns the blank each widened sheet had before. */
export function sideFives(host: HTMLElement, box: Box): Map<HTMLElement, number> {
  const before = new Map<HTMLElement, number>();
  for (const sheet of elKids(host).slice(0, -1)) for (const band of elKids(sheet).filter((k) => hasCls(k, 'plate-band'))) {
    for (const plate of elKids(band)) {
      if (!hasCls(plate, 'plate') || !elKids(plate).some((k) => elKids(k).some((f) => f.getAttribute('data-side') != null))) continue;
      const blank = sheetBlank(sheet, box, false, readMetric).blank;
      if (setSide(sheet, plate)) before.set(sheet, blank);
    }
  }
  return before;
}
